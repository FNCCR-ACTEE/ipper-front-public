import { computed, signal } from '@angular/core';
import maplibregl, { LngLatLike } from 'maplibre-gl';
import { Feature, FeatureCollection, Point } from 'geojson';
import { SitePointProperties } from '@domains/carto/carto.models';
import { ClusterMarkersManager } from '@shared/components/map/clustering';
import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS,
  CLUSTER_SWITCH_ZOOM,
} from './carto-layers.styles';
import { SITE_PIN_HEIGHT, SITE_PIN_SVG } from './site-pin.icon';
import { HoveredSite } from './sites-map.model';

const SITES_POINTS_SOURCE = 'sites-points';
const PIN_LABEL_GAP = 4;
const PIN_LABEL_OFFSET = SITE_PIN_HEIGHT + PIN_LABEL_GAP;

type SitePointFeature = Feature<Point, SitePointProperties>;

export class SitePins {
  private readonly _manager: ClusterMarkersManager<SitePointProperties>;
  private readonly _hoveredSiteId = signal<string | null>(null);
  private readonly _hoveredPoint = signal<{ x: number; y: number } | null>(null);

  readonly hoveredSite = computed<HoveredSite | null>(() => {
    const id = this._hoveredSiteId();
    const point = this._hoveredPoint();
    return id && point ? { id, point } : null;
  });

  constructor(
    private readonly _map: maplibregl.Map,
    onPinClick: (siteId: string) => void,
  ) {
    this._manager = new ClusterMarkersManager<SitePointProperties>(this._map, {
      sourceId: SITES_POINTS_SOURCE,
      clusterRadius: CLUSTER_RADIUS,
      clusterMaxZoom: CLUSTER_MAX_ZOOM,
      switchZoom: CLUSTER_SWITCH_ZOOM,
      pointAnchor: 'bottom',
      createPointElement: () => createPinElement(),
      pointId: (feature) => feature.properties.id,
      onPointClick: (feature) => onPinClick(feature.properties.id),
      onPointHover: (feature) => this._onHover(feature),
    });
  }

  setData(points: FeatureCollection<Point, SitePointProperties>): void {
    this._manager.setData(points);
  }

  private _onHover(feature: SitePointFeature | null): void {
    if (!feature) {
      this._hoveredSiteId.set(null);
      this._hoveredPoint.set(null);
      return;
    }
    const projected = this._map.project(feature.geometry.coordinates as LngLatLike);
    this._hoveredSiteId.set(feature.properties.id);
    this._hoveredPoint.set({ x: projected.x, y: projected.y - PIN_LABEL_OFFSET });
  }
}

function createPinElement(): HTMLElement {
  const element = document.createElement('div');
  element.className = 'ipper-site-pin';
  element.innerHTML = SITE_PIN_SVG;
  return element;
}
