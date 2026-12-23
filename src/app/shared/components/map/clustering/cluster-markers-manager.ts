import maplibregl, {
  GeoJSONFeature,
  GeoJSONSource,
  LngLatLike,
  Marker,
  PositionAnchor,
} from 'maplibre-gl';
import { Feature, FeatureCollection, GeoJsonProperties, Point } from 'geojson';
import { buildClusterElement, updateClusterElement } from './cluster-element';

export interface ClusterMarkersOptions<P extends GeoJsonProperties = GeoJsonProperties> {
  sourceId?: string;
  clusterRadius?: number;
  clusterMaxZoom?: number;
  /** Au-delà de ce zoom, plus aucun marqueur n'est rendu (relais des couches). */
  switchZoom?: number;
  pointAnchor?: PositionAnchor;
  createPointElement: (feature: Feature<Point, P>) => HTMLElement;
  /**
   * Identité stable d'un point pour la déduplication (la source n'ayant pas de
   * `promoteId`, `feature.id` est absent). Défaut : `feature.id`.
   */
  pointId?: (feature: Feature<Point, P>) => string | number;
  onClusterClick?: (feature: Feature<Point>, expansionZoom: number) => void;
  onPointClick?: (feature: Feature<Point, P>) => void;
  onPointHover?: (feature: Feature<Point, P> | null) => void;
  formatCount?: (count: number) => string;
}

interface ClusterProperties {
  cluster?: boolean;
  cluster_id?: number;
  point_count?: number;
}

interface TrackedMarker<P extends GeoJsonProperties> {
  marker: Marker;
  feature: Feature<Point, P>;
  isCluster: boolean;
  count: number;
}

const DEFAULT_FORMAT = new Intl.NumberFormat('fr-FR');
const MIN_CLUSTER_ZOOM_STEP = 1.5;

/**
 * Gère un clustering MapLibre rendu en marqueurs DOM (pattern « HTML cluster
 * markers ») : la source GeoJSON `cluster: true` assure le regroupement, mais
 * chaque bulle/pin est un `maplibregl.Marker` stylé en CSS.
 * Agnostique de la carte : réutilisable par
 * n'importe quelle instance `maplibregl.Map`.
 */
export class ClusterMarkersManager<P extends GeoJsonProperties = GeoJsonProperties> {
  private readonly _map: maplibregl.Map;
  private readonly _sourceId: string;
  private readonly _clusterRadius: number;
  private readonly _clusterMaxZoom: number;
  private readonly _switchZoom: number;
  private readonly _pointAnchor: PositionAnchor;
  private readonly _createPointElement: (feature: Feature<Point, P>) => HTMLElement;
  private readonly _pointId: (feature: Feature<Point, P>) => string | number;
  private readonly _onClusterClick?: (feature: Feature<Point>, zoom: number) => void;
  private readonly _onPointClick?: (feature: Feature<Point, P>) => void;
  private readonly _onPointHover?: (feature: Feature<Point, P> | null) => void;
  private readonly _formatCount: (count: number) => string;

  private readonly _probeLayerId: string;
  private readonly _markers = new Map<string, TrackedMarker<P>>();
  private _wired = false;
  private readonly _render = (): void => this._sync();

  constructor(map: maplibregl.Map, options: ClusterMarkersOptions<P>) {
    this._map = map;
    this._sourceId = options.sourceId ?? 'cluster-points';
    this._probeLayerId = `${this._sourceId}__probe`;
    this._clusterRadius = options.clusterRadius ?? 50;
    this._clusterMaxZoom = options.clusterMaxZoom ?? 14;
    this._switchZoom = options.switchZoom ?? 16;
    this._pointAnchor = options.pointAnchor ?? 'center';
    this._createPointElement = options.createPointElement;
    this._pointId = options.pointId ?? ((feature) => feature.id ?? '');
    this._onClusterClick = options.onClusterClick;
    this._onPointClick = options.onPointClick;
    this._onPointHover = options.onPointHover;
    this._formatCount = options.formatCount ?? ((count) => DEFAULT_FORMAT.format(count));
  }

  /**
   * (Re)construit la source clusterisée à partir des points fournis. La source
   * est créée avec les données réelles (et non une source vide alimentée
   * ensuite) car l'index de clustering MapLibre ne se recalcule pas de façon
   * fiable après un `setData` sur une source initialement vide.
   */
  setData(points: FeatureCollection<Point, P>): void {
    const source = this._map.getSource(this._sourceId) as GeoJSONSource | undefined;
    if (source) {
      source.setData(points);
      return;
    }
    this._map.addSource(this._sourceId, {
      type: 'geojson',
      data: points,
      cluster: true,
      clusterRadius: this._clusterRadius,
      clusterMaxZoom: this._clusterMaxZoom,
    });
    // Couche sonde invisible : sans couche référençant la source, MapLibre ne
    // charge pas ses tuiles et `querySourceFeatures` reste vide. On force donc
    // le chargement, le rendu réel restant assuré par les marqueurs DOM.
    this._map.addLayer({
      id: this._probeLayerId,
      type: 'circle',
      source: this._sourceId,
      paint: { 'circle-radius': 0, 'circle-opacity': 0 },
    });
    if (!this._wired) {
      this._map.on('render', this._render);
      this._wired = true;
    }
  }

  destroy(): void {
    if (this._wired) {
      this._map.off('render', this._render);
      this._wired = false;
    }
    this._clear();
    if (this._map.getLayer(this._probeLayerId)) {
      this._map.removeLayer(this._probeLayerId);
    }
    if (this._map.getSource(this._sourceId)) {
      this._map.removeSource(this._sourceId);
    }
  }

  private _sync(): void {
    if (this._map.getZoom() >= this._switchZoom) {
      this._clear();
      return;
    }
    if (!this._map.isSourceLoaded(this._sourceId)) {
      return;
    }

    const seen = new Set<string>();
    const features = this._map.querySourceFeatures(this._sourceId);
    for (const raw of features) {
      const props = (raw.properties ?? {}) as ClusterProperties;
      const isCluster = Boolean(props.cluster);
      const feature = this._asPoint(raw);
      const key = isCluster
        ? `cluster:${props.cluster_id}`
        : `point:${this._pointId(feature)}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const tracked = this._markers.get(key);
      if (tracked) {
        this._refresh(tracked, feature, props.point_count ?? 0);
        continue;
      }
      this._markers.set(
        key,
        isCluster
          ? this._createClusterMarker(feature, props.cluster_id, props.point_count ?? 0)
          : this._createPointMarker(feature),
      );
    }

    for (const [key, tracked] of this._markers) {
      if (!seen.has(key)) {
        tracked.marker.remove();
        this._markers.delete(key);
      }
    }
  }

  // supercluster réattribue les `cluster_id` à chaque reconstruction de l'index : une
  // même clé peut désigner un cluster de composition différente.
  private _refresh(
    tracked: TrackedMarker<P>,
    feature: Feature<Point, P>,
    count: number,
  ): void {
    tracked.feature = feature;
    const [lng, lat] = feature.geometry.coordinates;
    const current = tracked.marker.getLngLat();
    if (current.lng !== lng || current.lat !== lat) {
      tracked.marker.setLngLat([lng, lat]);
    }
    if (tracked.isCluster && tracked.count !== count) {
      tracked.count = count;
      updateClusterElement(tracked.marker.getElement(), count, this._formatCount);
    }
  }

  private _createClusterMarker(
    feature: Feature<Point, P>,
    clusterId: number | undefined,
    count: number,
  ): TrackedMarker<P> {
    const el = buildClusterElement(count, this._formatCount);
    const tracked: TrackedMarker<P> = {
      marker: new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(featureLngLat(feature))
        .addTo(this._map),
      feature,
      isCluster: true,
      count,
    };
    el.addEventListener('click', () => this._expandCluster(tracked, clusterId));
    return tracked;
  }

  private _expandCluster(tracked: TrackedMarker<P>, clusterId: number | undefined): void {
    const source = this._map.getSource(this._sourceId) as GeoJSONSource | undefined;
    if (!source || clusterId === undefined) {
      return;
    }
    void source.getClusterExpansionZoom(clusterId).then((expansionZoom) => {
      const clusterFeature = tracked.feature as Feature<Point>;
      if (this._onClusterClick) {
        this._onClusterClick(clusterFeature, expansionZoom);
        return;
      }
      // `expansionZoom` est le zoom minimal d'éclatement (parfois quasi égal au
      // zoom courant) : on garantit un pas visible tout en dépassant ce seuil.
      const zoom = Math.max(expansionZoom, this._map.getZoom() + MIN_CLUSTER_ZOOM_STEP);
      this._map.easeTo({ center: featureLngLat(clusterFeature), zoom });
    });
  }

  // Les listeners lisent `tracked.feature` au moment du clic : après un rafraîchissement,
  // la closure de création porterait des coordonnées et des propriétés périmées.
  private _createPointMarker(feature: Feature<Point, P>): TrackedMarker<P> {
    const el = this._createPointElement(feature);
    el.style.cursor = 'pointer';
    const tracked: TrackedMarker<P> = {
      marker: new maplibregl.Marker({ element: el, anchor: this._pointAnchor })
        .setLngLat(featureLngLat(feature))
        .addTo(this._map),
      feature,
      isCluster: false,
      count: 0,
    };
    el.addEventListener('click', () => this._onPointClick?.(tracked.feature));
    el.addEventListener('mouseenter', () => this._onPointHover?.(tracked.feature));
    el.addEventListener('mouseleave', () => this._onPointHover?.(null));
    return tracked;
  }

  // Les features de la source sont des Point : narrowing unique et documenté du
  // type MapLibre (GeoJSONFeature) vers le type GeoJSON typé attendu.
  private _asPoint(feature: GeoJSONFeature): Feature<Point, P> {
    return feature as unknown as Feature<Point, P>;
  }

  private _clear(): void {
    for (const { marker } of this._markers.values()) {
      marker.remove();
    }
    this._markers.clear();
  }
}

function featureLngLat(feature: Feature<Point>): LngLatLike {
  const [lng, lat] = feature.geometry.coordinates;
  return [lng, lat];
}
