import {
  Mesh,
  Material,
  LineSegments,
  Matrix4,
  Vector3,
  Vector4,
  MeshLambertMaterial,
  LineBasicMaterial,
} from 'three';
import { Feature, MultiPolygon, Polygon } from 'geojson';

export interface BuildingProperties {
  height?: number;
  color?: [number, number, number, number] | string;
  [key: string]: unknown;
}

export type BuildingFeature = Feature<MultiPolygon | Polygon, BuildingProperties>;

export interface ModelTransform {
  translateX: number;
  translateY: number;
  translateZ: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
}

export interface ExtrusionLayerState {
  hoveredMesh: Mesh | null;
  selectedMesh: Mesh | null;
  originalMaterials: Map<Mesh, Material>;
  wireframeMeshes: Map<Mesh, LineSegments>;
  currentProjectionMatrix: Matrix4;
  currentViewMatrix: Matrix4;
}

export interface ExtrusionMaterials {
  hoverMaterial: MeshLambertMaterial;
  selectedMaterial: MeshLambertMaterial;
  wireframeMaterial: LineBasicMaterial;
  wireframeHoverMaterial: LineBasicMaterial;
  wireframeSelectedMaterial: LineBasicMaterial;
}

export interface RaycastingVectors {
  rOrigin: Vector3;
  rDirection: Vector3;
  nearPoint: Vector4;
  farPoint: Vector4;
}

export interface MaplibreLayerArgs {
  defaultProjectionData: {
    mainMatrix: number[];
  };
}

export interface ExtrusionLayerOptions {
  /** Layer id */
  id?: string;

  /** Data source id */
  source: string;

  /**
   * Nom de la couche à lire dans les tuiles, obligatoire pour une source
   * vectorielle (MVT) : contrairement au GeoJSON, une tuile contient plusieurs
   * couches et MapLibre exige de savoir laquelle interroger.
   */
  sourceLayer?: string;

  /**
   * Zoom en deçà duquel la scène 3D n'est pas rendue. À aligner sur le `minzoom`
   * de la couche 2D adossée à la source, sinon les bâtiments déjà extrudés
   * restent visibles alors que leurs tuiles ne sont plus chargées.
   * @default 0
   */
  minZoom?: number;

  /**
   * Id d'une couche MapLibre 2D superposée aux bâtiments, utilisée uniquement
   * pour limiter les repaints au survol. `null` : repaint à chaque mousemove.
   * @default null
   */
  hitLayerId?: string | null;

  /** Default wall color @default '#fffdfa' */
  wallColor?: string;

  /** Default wall opacity @default 1 */
  wallOpacity?: number;

  /** Minimum building height (meters) @default 10 */
  buildingMinHeight?: number;

  /** Property name for building height in feature properties @default 'height' */
  heightProperty?: string;

  /** Property name for building color in feature properties @default 'color' */
  colorProperty?: string;

  /** hover color for hovered buildings @default '#ff6b35' */
  hoverColor?: string;
  /** hover opacity for hovered buildings @default 1 */
  hoverOpacity?: number;

  /** Selected color for selected buildings @default 'rgb(242, 246, 255)' */
  selectedColor?: string;
  /** Selected opacity for selected buildings @default 1 */
  selectedOpacity?: number;

  /** Wireframe color for buildings @default '#948c82' */
  wireframeColor?: string;
  /** Wireframe opacity for buildings @default 1.0 */
  wireframeOpacity?: number;
  /** Thickness of the wireframe edges in meters @default 0.05 */
  wireFrameThickness?: number;
  /** Wireframe color for hovered buildings @default '#ff4500' */
  wireFrameHoverColor?: string;
  /** Wireframe opacity for hovered buildings @default 1.0 */
  wireFrameHoverOpacity?: number;
  /** Wireframe color for selected buildings @default 'rgb(33, 104, 204)' */
  wireFrameSelectedColor?: string;
  /** Wireframe opacity for selected buildings @default 1.0 */
  wireFrameSelectedOpacity?: number;

  /**
   * Relèvement du soleil en radians, depuis le nord et dans le sens horaire :
   * 0 = nord, PI/2 = est, PI = sud, 3*PI/2 = ouest.
   * @default 0 (nord)
   */
  sunAzimuth?: number;
  /**
   * Hauteur du soleil au-dessus de l'horizon, en radians. Plus la valeur est
   * basse, plus les ombres portées sont longues.
   * @default SUN_ELEVATION_RAD
   */
  sunElevation?: number;
  /** Sun light intensity @default 1.5 */
  sunIntensity?: number;
  /** Fill light intensity @default 2 */
  fillLightIntensity?: number;

  /** Enable hover and click interactions @default true */
  interactive?: boolean;

  /** Callback fired when a building is clicked, receives the building id */
  onBatimentClick?: (id: string) => void;
}

export type StylingOptions = Required<
  Omit<
    ExtrusionLayerOptions,
    | 'source'
    | 'sourceLayer'
    | 'hitLayerId'
    | 'minZoom'
    | 'id'
    | 'interactive'
    | 'onBatimentClick'
  >
>;
