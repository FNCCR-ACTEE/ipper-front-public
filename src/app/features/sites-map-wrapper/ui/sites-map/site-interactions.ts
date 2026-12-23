import { computed, signal } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { SITE_FILL_LAYER_ID, SITES_SOURCE } from './carto-layers.styles';
import { HoveredSite } from './sites-map.model';

const QUERYABLE_SITE_LAYERS = [SITE_FILL_LAYER_ID];

type SiteFeatureState = 'hover' | 'selected';

export interface SiteInteractionsDeps {
  isKnownSite: (siteId: string) => boolean;
  onSiteSelected: (siteId: string | null) => void;
}

export class SiteInteractions {
  private readonly _hoveredSiteId = signal<string | null>(null);
  private readonly _hoveredPoint = signal<{ x: number; y: number } | null>(null);
  private readonly _dragging = signal(false);

  readonly hoveredSiteId = this._hoveredSiteId.asReadonly();
  readonly dragging = this._dragging.asReadonly();

  readonly hoveredSite = computed<HoveredSite | null>(() => {
    const id = this._hoveredSiteId();
    const point = this._hoveredPoint();
    return id && point ? { id, point } : null;
  });

  constructor(
    private readonly _map: maplibregl.Map,
    private readonly _deps: SiteInteractionsDeps,
  ) {
    this._wireEvents();
  }

  setSelected(previousSiteId: string | null, nextSiteId: string | null): void {
    if (previousSiteId) {
      this._setFeatureState(previousSiteId, 'selected', false);
    }
    if (nextSiteId) {
      this._setFeatureState(nextSiteId, 'selected', true);
    }
  }

  clearHover(): void {
    const hovered = this._hoveredSiteId();
    if (hovered) {
      this._setFeatureState(hovered, 'hover', false);
      this._hoveredSiteId.set(null);
    }
    this._hoveredPoint.set(null);
    this._map.getCanvas().style.cursor = '';
  }

  private _wireEvents(): void {
    this._map.on('click', (event) => {
      if (!this._isMapSurfaceClick(event)) {
        return;
      }
      this._deps.onSiteSelected(this._knownSiteIdAt(event.point));
    });

    this._map.on('dragstart', () => {
      this._dragging.set(true);
      this.clearHover();
    });

    this._map.on('dragend', () => this._dragging.set(false));

    this._map.on('mousemove', (event) => this._onMouseMove(event));

    this._map.on('mouseout', () => this.clearHover());
  }

  private _onMouseMove(event: maplibregl.MapMouseEvent): void {
    if (this._dragging()) {
      return;
    }
    const siteId = this._knownSiteIdAt(event.point);
    if (!siteId) {
      this.clearHover();
      return;
    }
    this._hover(siteId);
    this._hoveredPoint.set({ x: event.point.x, y: event.point.y });
    this._map.getCanvas().style.cursor = 'pointer';
  }

  private _hover(siteId: string): void {
    const previous = this._hoveredSiteId();
    if (previous === siteId) {
      return;
    }
    if (previous) {
      this._setFeatureState(previous, 'hover', false);
    }
    this._hoveredSiteId.set(siteId);
    this._setFeatureState(siteId, 'hover', true);
  }

  private _isMapSurfaceClick(event: maplibregl.MapMouseEvent): boolean {
    return event.originalEvent.target === this._map.getCanvas();
  }

  private _knownSiteIdAt(point: maplibregl.Point): string | null {
    const layers = QUERYABLE_SITE_LAYERS.filter((layer) => this._map.getLayer(layer));
    if (!layers.length) {
      return null;
    }
    const rawId = this._map.queryRenderedFeatures(point, { layers })[0]?.properties?.[
      'id'
    ];
    if (rawId === undefined || rawId === null) {
      return null;
    }
    const siteId = String(rawId);
    return this._deps.isKnownSite(siteId) ? siteId : null;
  }

  private _setFeatureState(siteId: string, key: SiteFeatureState, value: boolean): void {
    if (!this._map.getSource(SITES_SOURCE)) {
      return;
    }
    this._map.setFeatureState(
      { source: SITES_SOURCE, sourceLayer: SITES_SOURCE, id: siteId },
      { [key]: value },
    );
  }
}
