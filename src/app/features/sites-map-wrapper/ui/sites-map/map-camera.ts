import maplibregl, { LngLatBoundsLike } from 'maplibre-gl';
import { CLUSTER_SWITCH_ZOOM } from './carto-layers.styles';

const OVERVIEW_FIT: maplibregl.FitBoundsOptions = {
  padding: 40,
  maxZoom: 16,
  duration: 0,
};

const SITE_CENTER_DURATION_MS = 800;
const SITE_MIN_FOCUS_ZOOM = 15;

const TILTED_PITCH = 50;
const PITCH_ANIMATION_MS = 600;

export class MapCamera {
  private readonly _resizeObserver: ResizeObserver;
  private _deferredFrame: (() => void) | null = null;

  constructor(
    private readonly _map: maplibregl.Map,
    private readonly _container: HTMLElement,
  ) {
    this._resizeObserver = new ResizeObserver(() => this._onContainerResize());
    this._resizeObserver.observe(this._container);
  }

  frameOverview(bounds: LngLatBoundsLike): void {
    this._frame(bounds, OVERVIEW_FIT);
  }

  centerOnSite(bounds: LngLatBoundsLike): void {
    this._whenAttached(() => {
      this._map.resize();
      this._map.easeTo({
        center: maplibregl.LngLatBounds.convert(bounds).getCenter(),
        ...(this._map.getZoom() < CLUSTER_SWITCH_ZOOM && { zoom: SITE_MIN_FOCUS_ZOOM }),
        duration: SITE_CENTER_DURATION_MS,
      });
    });
  }

  zoomIn(): void {
    this._map.zoomIn();
  }

  zoomOut(): void {
    this._map.zoomOut();
  }

  togglePitch(): void {
    this._map.easeTo({
      pitch: this._map.getPitch() > 0 ? 0 : TILTED_PITCH,
      duration: PITCH_ANIMATION_MS,
    });
  }

  dispose(): void {
    this._resizeObserver.disconnect();
  }

  private _frame(bounds: LngLatBoundsLike, options: maplibregl.FitBoundsOptions): void {
    this._whenAttached(() => {
      this._map.resize();
      this._map.fitBounds(bounds, options);
    });
  }

  private _whenAttached(action: () => void): void {
    if (!this._container.isConnected) {
      this._deferredFrame = action;
      return;
    }
    action();
  }

  private _onContainerResize(): void {
    if (!this._container.isConnected) {
      return;
    }
    const deferred = this._deferredFrame;
    if (!deferred) {
      this._map.resize();
      return;
    }
    this._deferredFrame = null;
    this._whenAttached(deferred);
  }
}
