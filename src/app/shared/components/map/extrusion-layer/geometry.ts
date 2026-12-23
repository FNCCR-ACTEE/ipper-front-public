import {
  Vector2,
  Vector3,
  Shape,
  Path,
  ExtrudeGeometry,
  Mesh,
  Color,
  BufferGeometry,
  BufferAttribute,
  Group,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import * as maplibregl from 'maplibre-gl';
import {
  MultiPolygon,
  Position,
  GeoJSON,
  Feature,
  Geometry as GeoJSONGeometry,
} from 'geojson';
import { BuildingFeature, BuildingProperties, StylingOptions } from './types';

export class Geometry {
  private modelOrigin: [number, number];

  // Identifiants des bâtiments déjà extrudés : une feature MVT est répétée par
  // chaque tuile qui la recouvre, et `syncMeshes` rejoue la génération.
  private readonly _builtIds = new Set<string>();

  // Unit circle values for 4 radial segments (angles: 0°, 90°, 180°, 270°)
  private static readonly _COS4 = [1, 0, -1, 0];
  private static readonly _SIN4 = [0, 1, 0, -1];

  // Cession de main entre deux lots d'extrusion. `setTimeout(0)` est clampé par
  // les navigateurs à ~4 ms dès quelques imbrications : sur un budget de 8 ms,
  // la moitié du temps partait à attendre le timer au lieu de construire. Un
  // aller-retour `MessageChannel` rend la main à la boucle d'événements — le
  // navigateur peut peindre entre deux lots — sans ce plancher.
  //
  // Les résolveurs sont mis en file : un message rend la main au lot qui l'a
  // demandé, même si deux générations se chevauchent.
  private readonly _yieldChannel = new MessageChannel();
  private readonly _yieldResolvers: (() => void)[] = [];

  constructor(modelOrigin: [number, number]) {
    this.modelOrigin = modelOrigin;
    this._yieldChannel.port1.onmessage = () => this._yieldResolvers.shift()?.();
  }

  private _yieldToBrowser(): Promise<void> {
    return new Promise<void>((resolve) => {
      this._yieldResolvers.push(resolve);
      this._yieldChannel.port2.postMessage(null);
    });
  }

  public updateModelOrigin(origin: [number, number]): void {
    this.modelOrigin = origin;
  }

  /**
   * Position d'un point géographique dans le repère de la scène Three.js.
   *
   * Les groupes de bâtiments portent la transformation `scale.x = -1`,
   * `rotation.z = PI`, `rotation.x = -PI/2`, qui envoie un point local
   * (est, sud, hauteur) sur le monde (est, hauteur, sud) : l'axe vertical de la
   * scène est Y, et les mètres au sol se lisent sur X et Z.
   */
  public writeScenePosition(lngLat: Position, height: number, target: Vector3): Vector3 {
    const local = this.lngLatToLocalXY(lngLat);
    return target.set(local.x, height, local.y);
  }

  private lngLatToLocalXY([lng, lat]: Position): Vector2 {
    const mercatorCoord = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
    const centerMercator = maplibregl.MercatorCoordinate.fromLngLat(this.modelOrigin, 0);

    const localX =
      (mercatorCoord.x - centerMercator.x) /
      centerMercator.meterInMercatorCoordinateUnits();
    const localY =
      (mercatorCoord.y - centerMercator.y) /
      centerMercator.meterInMercatorCoordinateUnits();

    return new Vector2(localX, localY);
  }

  public createBuildingMesh(
    feature: BuildingFeature,
    buildingId: string,
    wireframeMaterial: MeshBasicMaterial,
    heightProperty: string,
    colorProperty: string,
    minHeight: number,
    defaultColor: string,
    defaultOpacity: number,
    wireframeThickness: number,
  ): Group {
    const coordinates =
      feature.geometry.type === 'MultiPolygon'
        ? feature.geometry.coordinates[0]
        : feature.geometry.coordinates;

    const properties = (feature.properties || {}) as BuildingFeature['properties'];
    const [outerRing, ...holes] = coordinates;

    const height = Number(properties[heightProperty] || minHeight);
    const color = new Color(defaultColor);
    const featureColor = properties[colorProperty];
    let opacity = defaultOpacity;

    if (typeof featureColor === 'string') {
      color.set(featureColor);
    } else if (Array.isArray(featureColor)) {
      const [r, g, b, a] = featureColor;
      color.setRGB(r, g, b);
      opacity = a !== undefined ? a : defaultOpacity;
    }

    const localCoords = outerRing.map((coord) => this.lngLatToLocalXY(coord));

    const shape = new Shape();
    localCoords.forEach((coord: Vector2, i: number) => {
      if (i === 0) shape.moveTo(coord.x, coord.y);
      else shape.lineTo(coord.x, coord.y);
    });

    // Build all rings (outer + holes), caching local coords to avoid recomputing
    const allRings: Vector2[][] = [localCoords];
    holes.forEach((holeCoords) => {
      const holeLocalCoords = holeCoords.map((coord) => this.lngLatToLocalXY(coord));
      const holePath = new Path();
      holeLocalCoords.forEach((coord: Vector2, i: number) => {
        if (i === 0) holePath.moveTo(coord.x, coord.y);
        else holePath.lineTo(coord.x, coord.y);
      });
      shape.holes.push(holePath);
      allRings.push(holeLocalCoords);
    });

    const extrudeSettings = {
      depth: height,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 8,
    };

    const geometry = new ExtrudeGeometry(shape, extrudeSettings);
    const material = new MeshLambertMaterial({
      color,
      transparent: opacity < 1.0,
      side: 2,
      opacity,
    });

    const mesh = new Mesh(geometry, material);
    mesh.userData = { buildingId, feature };
    mesh.renderOrder = 0;

    const group = new Group();
    group.userData = { buildingId, feature };

    mesh.castShadow = true;
    mesh.receiveShadow = false;

    group.add(mesh);

    const wireframeGeo = this._buildWireframeGeometry(
      allRings,
      height,
      wireframeThickness,
    );
    if (wireframeGeo) {
      const wireMesh = new Mesh(wireframeGeo, wireframeMaterial);
      wireMesh.userData = { isWireframe: true };
      group.add(wireMesh);
    }

    group.rotation.x = -Math.PI / 2;
    group.rotation.z = Math.PI;
    group.scale.x = -1;

    return group;
  }

  /**
   * Builds a wireframe BufferGeometry for all polygon rings by writing vertex positions
   * directly into typed arrays — no CylinderGeometry objects are allocated.
   *
   * Each cylinder uses 8 vertices (top ring + bottom ring, 4 segments each) and
   * 8 triangles (side faces only, caps omitted for thin cylinders).
   */
  private _buildWireframeGeometry(
    rings: Vector2[][],
    height: number,
    radius: number,
  ): BufferGeometry | null {
    // Worst-case: n vertical + 2n horizontal per ring
    let maxCylinders = 0;
    for (const ring of rings) maxCylinders += ring.length * 3;
    if (maxCylinders === 0) return null;

    const VERTS = 8; // 4 top + 4 bottom, no caps
    const TRIS = 8; // 4 quads × 2 triangles
    const positions = new Float32Array(maxCylinders * VERTS * 3);
    const indices = new Uint32Array(maxCylinders * TRIS * 3);
    const COS = Geometry._COS4;
    const SIN = Geometry._SIN4;

    let vp = 0; // vertex pointer (float index)
    let ip = 0; // index pointer

    const writeIndices = (base: number) => {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        indices[ip++] = base + i;
        indices[ip++] = base + j;
        indices[ip++] = base + i + 4;
        indices[ip++] = base + j;
        indices[ip++] = base + j + 4;
        indices[ip++] = base + i + 4;
      }
    };

    const writeVerticalCylinder = (cx: number, cy: number) => {
      const base = vp / 3;
      for (let i = 0; i < 4; i++) {
        positions[vp++] = radius * COS[i] + cx;
        positions[vp++] = -radius * SIN[i] + cy;
        positions[vp++] = height;
      }
      for (let i = 0; i < 4; i++) {
        positions[vp++] = radius * COS[i] + cx;
        positions[vp++] = -radius * SIN[i] + cy;
        positions[vp++] = 0;
      }
      writeIndices(base);
    };

    const writeHorizontalCylinder = (
      mx: number,
      my: number,
      z: number,
      ca: number,
      sa: number,
      halfDist: number,
    ) => {
      const base = vp / 3;
      // End at +halfDist along axis
      for (let i = 0; i < 4; i++) {
        positions[vp++] = radius * COS[i] * ca - halfDist * sa + mx;
        positions[vp++] = radius * COS[i] * sa + halfDist * ca + my;
        positions[vp++] = radius * SIN[i] + z;
      }
      // End at -halfDist along axis
      for (let i = 0; i < 4; i++) {
        positions[vp++] = radius * COS[i] * ca + halfDist * sa + mx;
        positions[vp++] = radius * COS[i] * sa - halfDist * ca + my;
        positions[vp++] = radius * SIN[i] + z;
      }
      writeIndices(base);
    };

    for (const ring of rings) {
      const n = ring.length;

      // Vertical corner cylinders (skip near-straight angles)
      for (let i = 0; i < n; i++) {
        const prev = ring[(i - 1 + n) % n];
        const curr = ring[i];
        const next = ring[(i + 1) % n];

        const v1x = prev.x - curr.x,
          v1y = prev.y - curr.y;
        const v2x = next.x - curr.x,
          v2y = next.y - curr.y;
        const cross = v1x * v2y - v1y * v2x;
        const dot = v1x * v2x + v1y * v2y;
        let angleDeg = Math.atan2(cross, dot) * (180 / Math.PI);
        if (angleDeg < 0) angleDeg += 360;
        if (angleDeg >= 150 && angleDeg <= 210) continue;

        writeVerticalCylinder(curr.x, curr.y);
      }

      // Horizontal edge cylinders (top and bottom of each edge)
      for (let i = 0; i < n; i++) {
        const start = ring[i];
        const end = ring[(i + 1) % n];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 1e-10) continue;

        const mx = (start.x + end.x) / 2;
        const my = (start.y + end.y) / 2;
        const angle = Math.PI / 2 + Math.atan2(dy, dx);
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);
        const halfDist = dist / 2;

        writeHorizontalCylinder(mx, my, height, ca, sa, halfDist);
        writeHorizontalCylinder(mx, my, 0, ca, sa, halfDist);
      }
    }

    if (vp === 0) return null;

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(positions.subarray(0, vp), 3));
    geo.setIndex(new BufferAttribute(indices.subarray(0, ip), 1));
    return geo;
  }

  /**
   * Lit les features polygonales de la source, quel que soit son type.
   *
   * - GeoJSON : la source porte l'intégralité des données (`_data`).
   * - Vectorielle (MVT) : il n'y a pas de FeatureCollection à lire. Les données
   *   ne vivent que dans les tuiles chargées, qu'il faut interroger via
   *   `querySourceFeatures` — d'où `sourceLayer`, obligatoire ici. Le résultat
   *   ne couvre que les tuiles présentes pour la vue et le zoom courants : la
   *   génération doit donc être rejouée au fil de la navigation (cf.
   *   `ExtrusionLayer.syncMeshes`).
   */
  private _readSourceFeatures(
    map: maplibregl.Map,
    sourceId: string,
    sourceLayer?: string,
  ): BuildingFeature[] {
    const source = map.getSource(sourceId);
    if (!source) {
      console.warn(`Extrusion: source "${sourceId}" not found`);
      return [];
    }

    let features: Feature<GeoJSONGeometry, BuildingProperties>[];
    if (source.type === 'vector') {
      if (!sourceLayer) {
        console.warn(
          `Extrusion: "sourceLayer" is required for the vector source "${sourceId}"`,
        );
        return [];
      }
      features = map.querySourceFeatures(sourceId, { sourceLayer });
    } else {
      const sourceData = (source as maplibregl.GeoJSONSource)._data as GeoJSON<
        MultiPolygon,
        BuildingProperties
      >;
      if (!sourceData || sourceData.type !== 'FeatureCollection') {
        console.warn('Invalid buildings source data');
        return [];
      }
      features = sourceData.features;
    }

    return features.filter(
      (f) => f.geometry?.type === 'MultiPolygon' || f.geometry?.type === 'Polygon',
    ) as BuildingFeature[];
  }

  /**
   * Construit les meshes manquants et les remet au maître d'oeuvre via
   * `onMeshCreated`. Idempotent : une feature déjà extrudée est ignorée, ce qui
   * permet de rejouer l'appel à chaque nouveau lot de tuiles sans doublonner.
   * En MVT une même feature est servie par toutes les tuiles qu'elle recouvre,
   * la déduplication par identifiant est donc indispensable.
   */
  public async generateBuildingMeshesAsync(
    map: maplibregl.Map,
    wireframeMaterial: MeshBasicMaterial,
    onMeshCreated: (buildingGroup: Group) => void,
    layerOptions: Required<StylingOptions>,
    sourceId: string,
    budgetMs = 8,
    sourceLayer?: string,
  ): Promise<void> {
    const features = this._readSourceFeatures(map, sourceId, sourceLayer);

    let frameStart = performance.now();
    for (const feature of features) {
      const buildingId = String(feature.id ?? this._builtIds.size);
      if (this._builtIds.has(buildingId)) {
        continue;
      }
      this._builtIds.add(buildingId);

      const buildingGroup = this.createBuildingMesh(
        feature,
        buildingId,
        wireframeMaterial,
        layerOptions.heightProperty,
        layerOptions.colorProperty,
        layerOptions.buildingMinHeight,
        layerOptions.wallColor,
        layerOptions.wallOpacity,
        layerOptions.wireFrameThickness,
      );
      onMeshCreated(buildingGroup);

      if (performance.now() - frameStart > budgetMs) {
        await this._yieldToBrowser();
        frameStart = performance.now();
      }
    }
  }

  /** Nombre de bâtiments déjà extrudés. */
  public get builtCount(): number {
    return this._builtIds.size;
  }

  /** À appeler quand les meshes sont retirés de la scène (changement de source). */
  public resetBuilt(): void {
    this._builtIds.clear();
  }
}
