import * as maplibregl from 'maplibre-gl';
import { BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { MultiPolygon, Polygon } from 'geojson';
import { ExtrusionRenderer } from './renderer';
import { Materials } from './materials';
import { Geometry } from './geometry';
import { InteractionHandler } from './interactions';
import { Selection } from './selection';
import { ExtrusionLayerOptions, StylingOptions } from './types';

const DEG_TO_RAD = Math.PI / 180;
// Soleil au nord : les façades exposées à la carte restent éclairées et les
// ombres portent vers l'observateur plutôt que de se cacher derrière les blocs.
const SUN_AZIMUTH_NORTH_RAD = 0;
// Hauteur volontairement franche : plus bas, les ombres s'allongent au point de
// se chevaucher en tissu urbain dense.
const SUN_ELEVATION_RAD = 55 * DEG_TO_RAD;

export const defaultOptions: Omit<
  Required<ExtrusionLayerOptions>,
  'source' | 'sourceLayer' | 'onBatimentClick'
> & { interactive: boolean; hitLayerId: string | null; minZoom: number } = {
  id: '3d-buildings',
  // default state
  wallColor: '#fffdfa',
  wallOpacity: 1,
  wireframeColor: '#948c82',
  wireframeOpacity: 1.0,
  // hover
  hoverColor: '#ff6b35',
  hoverOpacity: 1,
  wireFrameHoverColor: '#ff4500',
  wireFrameHoverOpacity: 1.0,
  // selected
  selectedColor: 'rgb(242, 246, 255)',
  selectedOpacity: 1,
  wireFrameSelectedColor: 'rgb(33, 104, 204)',
  wireFrameSelectedOpacity: 1.0,
  // Extrusion params
  heightProperty: 'height',
  colorProperty: 'color',
  buildingMinHeight: 10,
  wireFrameThickness: 0.05,
  // Lighting params
  sunAzimuth: SUN_AZIMUTH_NORTH_RAD,
  sunElevation: SUN_ELEVATION_RAD,
  sunIntensity: 1.5,
  fillLightIntensity: 2,
  interactive: true,
  hitLayerId: null,
  minZoom: 0,
};

export class ExtrusionLayer implements maplibregl.CustomLayerInterface {
  public id: string;
  public type = 'custom' as const;
  public renderingMode = '3d' as const;
  public source: string;
  public sourceLayer?: string;

  private map!: maplibregl.Map;
  private renderer: ExtrusionRenderer;
  private materials: Materials;
  private geometry!: Geometry;
  private selection!: Selection;
  private interactionHandler!: InteractionHandler;
  private options: StylingOptions;
  private interactive: boolean;
  private hitLayerId: string | null;
  private minZoom: number;
  private onBatimentClick: (id: string) => void;
  private _added = false;
  private _selectionArea: Polygon | MultiPolygon | null = null;
  private _hoverArea: Polygon | MultiPolygon | null = null;
  private _originAnchored = false;
  private _syncing = false;
  private _resyncPending = false;
  private readonly _onSourceUpdate = () => void this.syncMeshes();
  private readonly _onSourceData = (event: maplibregl.MapSourceDataEvent) => {
    if (event.sourceId === this.source && event.isSourceLoaded) {
      void this.syncMeshes();
    }
  };
  // Vecteurs de travail du recadrage des ombres, réalloués à chaque frame sinon.
  private readonly _shadowCenter = new Vector3();
  private readonly _shadowNe = new Vector3();
  private readonly _shadowSw = new Vector3();

  constructor({
    id = '3d-buildings',
    source,
    sourceLayer,
    interactive = true,
    hitLayerId = null,
    minZoom = 0,
    onBatimentClick,
    ...options
  }: Partial<ExtrusionLayerOptions> & Required<Pick<ExtrusionLayerOptions, 'source'>>) {
    this.id = id;
    this.source = source;
    this.sourceLayer = sourceLayer;
    this.interactive = interactive;
    this.hitLayerId = hitLayerId;
    this.minZoom = minZoom;
    this.onBatimentClick =
      onBatimentClick ??
      (() => {
        // default no-op, overridden
      });

    this.options = {
      ...defaultOptions,
      ...options,
    } as StylingOptions;

    this.renderer = new ExtrusionRenderer();
    this.materials = new Materials(this.options);
  }

  public onAdd(
    map: maplibregl.Map,
    gl: WebGLRenderingContext | WebGL2RenderingContext,
  ): void {
    this.map = map;
    this.selection = new Selection(this.materials, this.renderer.scene, map);
    this.renderer.initialize(gl, map, this.options);

    const modelOrigin = map.getCenter().toArray() as [number, number];
    this.geometry = new Geometry(modelOrigin);
    this.interactionHandler = new InteractionHandler(
      map,
      this.renderer.scene,
      this.selection,
      this.interactive,
      this.onBatimentClick,
      this.hitLayerId,
    );

    // Source vectorielle : les features n'existent que dans les tuiles chargées
    // pour la vue courante. Chaque nouveau lot de tuiles apporte des bâtiments
    // encore absents de la scène, il faut donc rejouer la génération.
    //
    // Deux déclencheurs, complémentaires et non redondants :
    // - `sourcedata` signale l'arrivée d'un lot de tuiles sans attendre que la
    //   caméra s'arrête. En navigation continue, `idle` reste muet plusieurs
    //   secondes pendant que les lots arrivent : les bâtiments apparaissaient
    //   avec ce retard.
    // - `idle` couvre le cas inverse — se déplacer sur des tuiles déjà en
    //   cache, où `sourcedata` n'émet rien du tout : sans lui, les bâtiments
    //   d'une zone déjà visitée ne seraient jamais extrudés.
    //
    // `syncMeshes` est idempotent et sérialisé, et une passe sans nouveau mesh
    // ne coûte qu'une relecture de la source : le recouvrement est sans effet.
    if (this._isVectorSource()) {
      map.on('sourcedata', this._onSourceData);
      map.on('idle', this._onSourceUpdate);
    }

    this._added = true;
    // Une emprise a pu être posée avant que MapLibre n'ajoute la couche.
    this.selection.setSelectionArea(this._selectionArea);
    this.selection.setHoverArea(this._hoverArea);
  }

  private _isVectorSource(): boolean {
    return this.map.getSource(this.source)?.type === 'vector';
  }

  /**
   * Construit les meshes absents de la scène. Idempotent et sérialisé : sûr à
   * rappeler à chaque arrivée de tuiles.
   */
  public async syncMeshes(): Promise<void> {
    // Sous `minZoom` les tuiles sont trop généralisées pour donner des volumes
    // exploitables, et `render` masque de toute façon la couche. Extruder là
    // serait doublement nuisible : l'origine du modèle se figerait sur la vue
    // d'ensemble (cf. `_originAnchored`), à des centaines de kilomètres des
    // bâtiments réels, et les identifiants extrudés depuis ces tuiles seraient
    // ensuite ignorés par la déduplication une fois au bon zoom.
    if (this.map.getZoom() < this.minZoom) {
      return;
    }
    // La toute première passe fige l'origine du modèle sur le centre courant, et
    // ce choix est définitif. La faire pendant un déplacement de caméra
    // l'ancrerait sur une position de transit — au milieu d'un `fitBounds`, par
    // exemple — loin des bâtiments qui seront finalement affichés. On attend
    // donc que la caméra soit posée ; `idle` s'en charge juste après.
    if (!this._originAnchored && this.map.isMoving()) {
      return;
    }
    if (this._syncing) {
      this._resyncPending = true;
      return;
    }
    this._syncing = true;
    try {
      do {
        this._resyncPending = false;
        // La scène est ancrée sur le centre de la carte à l'`onAdd`, qui peut
        // précéder le cadrage réel (fitBounds). Tant qu'aucun bâtiment n'est
        // extrudé, on réancre : sinon les coordonnées locales se comptent en
        // centaines de kilomètres et la précision float s'effondre.
        if (!this._originAnchored) {
          const origin = this.map.getCenter().toArray() as [number, number];
          this.renderer.setModelOrigin(origin);
          this.geometry.updateModelOrigin(origin);
        }

        const builtBefore = this.geometry.builtCount;
        await this.geometry.generateBuildingMeshesAsync(
          this.map,
          this.materials.wireframeMaterial,
          (buildingGroup: Group) => this.renderer.scene.add(buildingGroup),
          this.options,
          this.source,
          undefined,
          this.sourceLayer,
        );

        if (!this._originAnchored && this.geometry.builtCount > 0) {
          this._originAnchored = true;
          this.map.triggerRepaint();
        }

        // Les bâtiments tout juste extrudés doivent rejoindre la sélection et le
        // survol s'ils tombent dans les emprises courantes. Sans nouveau mesh,
        // rien à revoir : le test d'appartenance coûte un parcours complet de la
        // scène.
        if (this.geometry.builtCount > builtBefore) {
          this.selection.applySelectionArea();
          this.selection.applyHoverArea();
        }
      } while (this._resyncPending);
    } finally {
      this._syncing = false;
    }
  }

  public async generateMeshesAsync(): Promise<void> {
    await this.syncMeshes();
    this._warmupMaterials();
  }

  private _warmupMaterials(): void {
    const geo = new BoxGeometry(0.001, 0.001, 0.001);
    const dummies = [
      new Mesh(geo, this.materials.selectedMaterial),
      new Mesh(geo, this.materials.hoverMaterial),
      new Mesh(geo, this.materials.wireframeSelectedMaterial),
      new Mesh(geo, this.materials.wireframeHoverMaterial),
    ];
    dummies.forEach((m) => this.renderer.scene.add(m));
    this.renderer.renderer.compile(this.renderer.scene, this.renderer.camera);
    dummies.forEach((m) => this.renderer.scene.remove(m));
    geo.dispose();
  }

  public onRemove(): void {
    this._added = false;
    this.map.off('sourcedata', this._onSourceData);
    this.map.off('idle', this._onSourceUpdate);
    this.interactionHandler.destroy();
    this.geometry.resetBuilt();
    this.renderer.dispose();
  }

  public remove(map: maplibregl.Map): void {
    if (map.getLayer(this.id)) map.removeLayer(this.id);
  }

  public render(
    gl: WebGL2RenderingContext | WebGLRenderingContext,
    args: maplibregl.CustomRenderMethodInput,
  ): void {
    // Sous `minZoom` les tuiles ne sont plus chargées : afficher les meshes déjà
    // construits laisserait des bâtiments isolés au milieu de rien.
    if (this.map.getZoom() < this.minZoom) {
      return;
    }
    this._updateShadowVolume();
    this.interactionHandler.updateRaycasterFromMapLibre(
      this.renderer.getCurrentProjectionMatrix(),
    );
    if (this.interactive) {
      this.interactionHandler.checkHover();
    }
    this.renderer.render(gl, args);
  }

  /**
   * Recadre le volume d'ombre sur la portion de carte visible : sans cela, seuls
   * les bâtiments proches de l'origine du modèle sont éclairés par la lumière
   * projetante (cf. `ExtrusionRenderer.updateShadowVolume`).
   */
  private _updateShadowVolume(): void {
    const bounds = this.map.getBounds();
    this.geometry.writeScenePosition(
      this.map.getCenter().toArray(),
      0,
      this._shadowCenter,
    );
    this.geometry.writeScenePosition(bounds.getNorthEast().toArray(), 0, this._shadowNe);
    this.geometry.writeScenePosition(bounds.getSouthWest().toArray(), 0, this._shadowSw);

    const extent =
      Math.max(
        Math.abs(this._shadowNe.x - this._shadowSw.x),
        Math.abs(this._shadowNe.z - this._shadowSw.z),
      ) / 2;
    this.renderer.updateShadowVolume(this._shadowCenter, extent);
  }

  public setSelection(buildingIds: string[]): void {
    this.selection.setSelection(buildingIds);
  }

  /**
   * Sélectionne les bâtiments compris dans une emprise — celle d'un site —
   * plutôt que par identifiants. `null` vide la sélection.
   */
  public setSelectionArea(area: Polygon | MultiPolygon | null): void {
    this._selectionArea = area;
    if (this._added) {
      this.selection.setSelectionArea(area);
    }
  }

  /**
   * Met en survol les bâtiments compris dans une emprise — celle du site sous le
   * curseur. `null` relâche.
   */
  public setHoverArea(area: Polygon | MultiPolygon | null): void {
    this._hoverArea = area;
    if (this._added) {
      this.selection.setHoverArea(area);
    }
  }
  public selectBuilding(buildingId: string): boolean {
    return this.selection.selectBuilding(buildingId);
  }
  public unselectBuilding(buildingId: string): boolean {
    return this.selection.unselectBuilding(buildingId);
  }
  public clearSelection(): void {
    this.selection.clearSelection();
  }
}
