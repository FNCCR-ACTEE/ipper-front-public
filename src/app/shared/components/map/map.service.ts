import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import maplibregl, { LngLatLike } from 'maplibre-gl';
import { FeatureCollection } from 'geojson';
import { MapPatternService } from './map-pattern.service';
import { MapSourcesService } from './map-sources.service';
import { MapMarkersService } from './map-markers.service';
import { MapSelectionService } from './map-selection.service';

export const FRANCE_CENTER_COORDINATES: LngLatLike = [2.3488, 48.8534];
export const ADRESSE_ZOOM = 16;
export const FRANCE_ZOOM = 5;

export interface MapView {
  center: LngLatLike;
  zoom: number;
}

export const COMMON_MAP_CONFIG: Partial<maplibregl.MapOptions> = {
  center: FRANCE_CENTER_COORDINATES,
  zoom: FRANCE_ZOOM,
  touchPitch: false,
  dragRotate: false,
  canvasContextAttributes: {
    antialias: true,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: false,
    desynchronized: false,
    contextType: 'webgl2',
  },
};

@Injectable()
export class MapService {
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _dotPatternService = inject(MapPatternService);
  private readonly _sourcesService = inject(MapSourcesService);
  private readonly _markersService = inject(MapMarkersService);
  private readonly _selectionService = inject(MapSelectionService);
  private _map!: maplibregl.Map;
  private _initialized = signal(false);
  private _getSelectedBatiments: () => string[] = () => [];
  private _interactive = false;
  private _onBatimentClick: (id: string) => void = () => {
    // default no-op, overridden via setOnBatimentClick
  };

  get initialized(): boolean {
    return this._initialized();
  }

  get hasExtrusionLayer(): boolean {
    return this._sourcesService.hasExtrusionLayer;
  }

  init(
    container: HTMLElement,
    options: {
      showMap: boolean;
      pitched: boolean;
      interactive: boolean;
      controls: boolean;
    },
  ): void {
    this._destroyRef.onDestroy(() => this._map?.remove());
    this._interactive = options.interactive;
    this._map = new maplibregl.Map({
      ...COMMON_MAP_CONFIG,
      container,
      style: options.showMap ? '/data/styles.json' : '/data/uni.json',
      pitch: options.pitched ? 50 : 0,
      interactive: options.interactive,
    });
    this._map.once('load', () => {
      this._map.resize();
      if (!options.controls) {
        this._map.scrollZoom.disable();
        this._map.dragPan.disable();
        this._map.dragRotate.disable();
        this._map.keyboard.disable();
        this._map.doubleClickZoom.disable();
        this._map.touchZoomRotate.disable();
        this._map.touchPitch.disable();
        this._map.getCanvasContainer().classList.remove('maplibregl-interactive');
      }
    });
  }

  initListeners(options: {
    getSelectedBatiments: () => string[];
    getAnimated: () => boolean;
    onMapLoaded: () => void;
    onBatimentClick: (id: string) => void;
  }): void {
    this._getSelectedBatiments = options.getSelectedBatiments;
    this._onBatimentClick = options.onBatimentClick;
    this._sourcesService.init(this._map);
    this._markersService.init(this._map);

    this._map.on('load', () => {
      this._initialized.set(true);
      this._dotPatternService.setup(this._map);
      if (options.getAnimated()) {
        this.rotateCamera(0);
      }
    });

    this._map.on('idle', () => {
      options.onMapLoaded();
      this._selectionService.selectFeature(options.getSelectedBatiments());
    });
  }

  generateLayers(
    batiments: FeatureCollection | null,
    sites: FeatureCollection | null,
  ): void {
    this._sourcesService.resetBatimentsSource(batiments);
    this._sourcesService.resetSitesSource(sites);
    setTimeout(async () => {
      this._markersService.setBatimentFeatures(batiments);
      this._markersService.clearMarkers();
      this._markersService.addMarkers(
        this._interactive ? this._onBatimentClick : undefined,
      );
      await this._sourcesService.applyLayers({
        interactive: this._interactive,
        onBatimentClick: this._onBatimentClick,
      });
      this._selectionService.selectFeature(this._getSelectedBatiments());
    }, 0);
  }

  jumpToView(view: MapView): void {
    this._map.jumpTo(view);
  }

  selectFeature(selectedBatiments: string[]): void {
    this._selectionService.selectFeature(selectedBatiments);
  }

  rotateCamera(timestamp: number): void {
    const center = this._map.getCenter();
    const zoom = this._map.getZoom();
    const pitch = this._map.getPitch();

    const secondsPerRotation = 60;
    const bearing = (timestamp / (secondsPerRotation * 1000)) * 360;

    this._map.jumpTo({ center, zoom, bearing: bearing % 360, pitch });

    requestAnimationFrame(this.rotateCamera.bind(this));
  }
}
