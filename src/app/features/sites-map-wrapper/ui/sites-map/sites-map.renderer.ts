import {
  computed,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import maplibregl, { LngLatBoundsLike, LngLatLike, VectorTileSource } from 'maplibre-gl';
import { FeatureCollection, MultiPolygon, Point, Polygon } from 'geojson';
import { CartoApiService } from '@domains/carto/carto.api';
import { CartoLayer, SitePointProperties } from '@domains/carto/carto.models';
import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import { TokenService } from '@domains/authentication/token.service';
import { ExtrusionLayer } from '@shared/components/map/extrusion-layer';
import { MapPatternService } from '@shared/components/map/map-pattern.service';
import {
  BATIMENTS_SOURCE,
  SITE_FILTERABLE_LAYER_IDS,
  SITES_SOURCE,
  TOP_LABEL_LAYER_ID,
} from './carto-layers.styles';
import { createBatimentsExtrusionLayer } from './batiments-extrusion';
import { MapCamera } from './map-camera';
import { buildSitesMapStyle, EXTRUSION_READY_CANVAS } from './map-style';
import { SiteInteractions } from './site-interactions';
import { SitePins } from './site-pins';
import { HoveredSite, MapScale, SiteAnchor } from './sites-map.model';
import { boundsWithMarginMeters, computeMapScale, screenRectOf } from './sites-map.utils';

export type { HoveredSite, MapScale } from './sites-map.model';

const FRANCE_CENTER: LngLatLike = [2.3488, 48.8534];
const FRANCE_ZOOM = 5;
const SITE_FOCUS_MARGIN_M = 100;
const AUTHENTICATED_TILE_PATH = '/carto/tiles/';

@Injectable({ providedIn: 'root' })
export class SitesMapRenderer {
  private readonly _cartoApi = inject(CartoApiService);
  private readonly _siteStore = inject(SiteStore);
  private readonly _tokenService = inject(TokenService);
  private readonly _patterns = inject(MapPatternService);
  private readonly _opStore = inject(OpStore);

  private readonly _map = signal<maplibregl.Map | null>(null);
  private readonly _camera = signal<MapCamera | null>(null);
  private readonly _interactions = signal<SiteInteractions | null>(null);
  private readonly _pins = signal<SitePins | null>(null);
  private readonly _extrusion = signal<ExtrusionLayer | null>(null);
  private readonly _loaded = signal(false);
  private readonly _scale = signal<MapScale | null>(null);
  private readonly _selectedSiteId = signal<string | null>(null);
  private readonly _selectedAnchor = linkedSignal<SiteAnchor | null>(() =>
    this._computeSelectedAnchor(),
  );

  private readonly _host = signal<HTMLElement | null>(null);
  private readonly _appliedTileUrls = new Map<CartoLayer, string>();
  private _container: HTMLElement | null = null;

  readonly isLoaded = this._loaded.asReadonly();
  readonly scale = this._scale.asReadonly();
  readonly selectedAnchor = this._selectedAnchor.asReadonly();
  readonly sitesPoints = this._cartoApi.sitesPoints;

  readonly hoveredSite = computed<HoveredSite | null>(() => {
    const interactions = this._interactions();
    if (interactions?.dragging()) {
      return null;
    }
    return this._pins()?.hoveredSite() ?? interactions?.hoveredSite() ?? null;
  });

  constructor() {
    effect(() => {
      const hoveredSiteId = this._interactions()?.hoveredSiteId() ?? null;
      this._extrusion()?.setHoverArea(this._empriseOf(hoveredSiteId));
    });

    effect(() => {
      const host = this._host();
      const opId = this._opStore.selectedOpId();
      if (!host || !opId || this._map()) {
        return;
      }
      untracked(() => this._createMap(host, opId));
    });

    effect(() => {
      const map = this._map();
      const opId = this._opStore.selectedOpId();
      if (!map || !opId) {
        return;
      }
      const tileUrls = this._cartoTileUrls(opId);
      untracked(() => this._applyTileUrls(map, tileUrls));
    });
  }

  attach(host: HTMLElement): void {
    this._host.set(host);
    if (this._container) {
      host.appendChild(this._container);
    }
  }

  detach(): void {
    this._container?.remove();
  }

  recenter(bounds: LngLatBoundsLike | null): void {
    if (bounds) {
      this._camera()?.frameOverview(bounds);
    }
  }

  zoomIn(): void {
    this._camera()?.zoomIn();
  }

  zoomOut(): void {
    this._camera()?.zoomOut();
  }

  togglePitch(): void {
    this._camera()?.togglePitch();
  }

  updateSitesPoints(points: FeatureCollection<Point, SitePointProperties>): void {
    const map = this._map();
    if (!map) {
      return;
    }
    let pins = this._pins();
    if (!pins) {
      pins = new SitePins(map, (siteId) => this._siteStore.setSelectedSiteId(siteId));
      this._pins.set(pins);
    }
    pins.setData(points);
  }

  setSelectedFeature(previousSiteId: string | null, nextSiteId: string | null): void {
    this._interactions()?.setSelected(previousSiteId, nextSiteId);
    this._extrusion()?.setSelectionArea(this._empriseOf(nextSiteId));
    this._selectedSiteId.set(nextSiteId);
    if (nextSiteId) {
      this._focusOnSite(nextSiteId);
    }
  }

  setVisibleSiteIds(siteIds: string[] | null, hasActiveFilters: boolean): void {
    const map = this._map();
    if (!map) {
      return;
    }
    const filter: maplibregl.FilterSpecification | null =
      hasActiveFilters && siteIds ? ['in', ['get', 'id'], ['literal', siteIds]] : null;

    for (const layerId of SITE_FILTERABLE_LAYER_IDS) {
      if (map.getLayer(layerId)) {
        map.setFilter(layerId, filter);
      }
    }
  }

  private _createMap(host: HTMLElement, opId: string): void {
    const container = createMapContainer();
    host.appendChild(container);
    this._container = container;

    const tileUrls = this._cartoTileUrls(opId);
    this._rememberTileUrls(tileUrls);

    const map = new maplibregl.Map({
      container,
      style: buildSitesMapStyle((layer) => tileUrls[layer]),
      center: FRANCE_CENTER,
      zoom: FRANCE_ZOOM,
      attributionControl: false,
      canvasContextAttributes: EXTRUSION_READY_CANVAS,
      transformRequest: (url) => this._authorizeCartoTiles(url),
    });

    map.on('load', () => void this._onMapLoaded(map));
    map.on('move', () => {
      this._scale.set(computeMapScale(map));
      this._selectedAnchor.set(this._computeSelectedAnchor());
    });
    map.on('resize', () => this._selectedAnchor.set(this._computeSelectedAnchor()));

    this._map.set(map);
    this._camera.set(new MapCamera(map, container));
    this._interactions.set(
      new SiteInteractions(map, {
        isKnownSite: (siteId) => !!this._siteStore.entityMap()[siteId],
        onSiteSelected: (siteId) =>
          this._siteStore.setSelectedSiteId(siteId ?? undefined),
      }),
    );
  }

  private async _onMapLoaded(map: maplibregl.Map): Promise<void> {
    this._patterns.setup(map);
    this._scale.set(computeMapScale(map));

    const extrusion = createBatimentsExtrusionLayer();
    map.addLayer(extrusion, TOP_LABEL_LAYER_ID);
    this._extrusion.set(extrusion);
    this._loaded.set(true);

    await extrusion.generateMeshesAsync();
  }

  private _cartoTileUrls(opId: string): Record<CartoLayer, string> {
    return {
      [SITES_SOURCE]: this._cartoApi.buildTileUrl(SITES_SOURCE, opId),
      [BATIMENTS_SOURCE]: this._cartoApi.buildTileUrl(BATIMENTS_SOURCE, opId),
    };
  }

  private _rememberTileUrls(tileUrls: Record<CartoLayer, string>): void {
    for (const [layer, url] of Object.entries(tileUrls) as [CartoLayer, string][]) {
      this._appliedTileUrls.set(layer, url);
    }
  }

  private _applyTileUrls(
    map: maplibregl.Map,
    tileUrls: Record<CartoLayer, string>,
  ): void {
    for (const [layer, url] of Object.entries(tileUrls) as [CartoLayer, string][]) {
      if (this._appliedTileUrls.get(layer) === url) {
        continue;
      }
      this._appliedTileUrls.set(layer, url);
      (map.getSource(layer) as VectorTileSource | undefined)?.setTiles([url]);
    }
  }

  private _authorizeCartoTiles(url: string): maplibregl.RequestParameters {
    return url.includes(AUTHENTICATED_TILE_PATH)
      ? { url, headers: { Authorization: `Bearer ${this._tokenService.getToken()}` } }
      : { url };
  }

  private _focusOnSite(siteId: string): void {
    const bounds = boundsWithMarginMeters(this._empriseOf(siteId), SITE_FOCUS_MARGIN_M);
    if (bounds) {
      this._camera()?.centerOnSite(bounds);
    }
  }

  private _computeSelectedAnchor(): SiteAnchor | null {
    const map = this._map();
    const rect = map ? screenRectOf(map, this._empriseOf(this._selectedSiteId())) : null;
    if (!map || !rect) {
      return null;
    }
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    return { rect, viewport: { width, height } };
  }

  private _empriseOf(siteId: string | null): Polygon | MultiPolygon | null {
    return siteId ? (this._siteStore.entityMap()[siteId]?.emprise ?? null) : null;
  }
}

function createMapContainer(): HTMLElement {
  const container = document.createElement('div');
  container.style.width = '100%';
  container.style.height = '100%';
  return container;
}
