import { effect, inject, Injectable, signal } from '@angular/core';
import maplibregl, { LngLatBoundsLike } from 'maplibre-gl';
import { centroid, point, buffer, bbox, type AllGeoJSON } from '@turf/turf';
import { captureException } from '@sentry/angular';
import { COMMON_MAP_CONFIG } from '@shared/components/map/map.service';
import { MultiPolygon } from 'geojson';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { parcelleOverlayLayers } from './map/layers';
import { FeatureExtractService } from './map/services/feature-extract.service';
import { MapLayerManagerService } from './map/services/map-layer-manager.service';
import { MapInteractionService } from './map/services/map-interaction.service';
import { ParcelleMarkerService } from './map/services/parcelle-marker.service';
import { MAP_CONFIG } from './map/constants/map-config';
import { SourceIds } from './map/constants/layer-ids';
import { LocaliserSiteFacade } from '../../localiser-site.facade';

const PLAN_IGN_STYLE = '/data/styles.json';

@Injectable()
export class DefinitionParcelleMap {
  private _adressesApi = inject(AdressesApiService);
  private readonly featureExtractService = inject(FeatureExtractService);
  private readonly mapLayerManagerService = inject(MapLayerManagerService);
  private readonly mapInteractionService = inject(MapInteractionService);
  private readonly parcelleMarkerService = inject(ParcelleMarkerService);
  private readonly _facade = inject(LocaliserSiteFacade);

  public readonly selectedParcelle = this._facade.selectedParcelle;
  public readonly mapLoaded = signal<boolean>(false);
  public readonly mapIdleTick = signal(0);
  public readonly lastCoordinates = signal<[number, number] | null>(null);

  public map!: maplibregl.Map;

  constructor() {
    // Effect pour mettre à jour le style de la parcelle sélectionnée
    effect(() => {
      const parcelle = this.selectedParcelle();
      if (this.map && parcelle) {
        this.mapLayerManagerService.updateSelectedParcelleStyle(parcelle.id);
      }
    });
  }

  /**
   * Charge depuis l'API les RNBs contenus dans la parcelle et les surligne sur la carte
   */
  private async highlightParcelleRnbs(idu: string): Promise<void> {
    try {
      const rnbs = await this._adressesApi.getRnbsByParcelle(idu);
      if (this.selectedParcelle()?.id !== idu) {
        return;
      }
      this.mapLayerManagerService.updateClickedParcelleRnbLayer(
        rnbs.map((rnb) => rnb.rnbId),
      );
    } catch (error) {
      console.error('[highlightParcelleRnbs] Error loading RNBs:', error);
      captureException(error, {
        tags: { feature: 'map-localiser', operation: 'load-rnbs' },
        level: 'error',
      });
    }
  }

  /**
   * Initialisation de la carte
   */
  public init(element: HTMLElement): void {
    this.map = new maplibregl.Map({
      ...COMMON_MAP_CONFIG,
      container: element,
      style: PLAN_IGN_STYLE,
      maxZoom: MAP_CONFIG.MAX_ZOOM,
      scrollZoom: true,
      boxZoom: true,
      dragPan: true,
      keyboard: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
      cooperativeGestures: false,
    });

    // Initialiser tous les services avec l'instance de la carte
    this.featureExtractService.initialize(this.map);
    this.mapLayerManagerService.initialize(this.map);
    this.mapInteractionService.initialize(this.map);
    this.parcelleMarkerService.initialize(this.map);

    this.map.once('load', () => {
      this._addParcelleOverlaySourcesAndLayers();
      this.mapLoaded.set(true);
      this.enableInteractions();
      this.mapLayerManagerService.ensureTopLayersOnTop();
      this._syncMarkerLabelVisibility();
      this.map.on('zoom', () => this._syncMarkerLabelVisibility());
      this.map.on('idle', () => {
        this.mapIdleTick.update((value) => value + 1);
      });
    });
  }

  private _syncMarkerLabelVisibility(): void {
    this.map
      .getContainer()
      .classList.toggle(
        'map-localiser--show-labels',
        this.map.getZoom() >= MAP_CONFIG.UNLOCATED_MARKER_LABEL_MIN_ZOOM,
      );
  }

  private _addParcelleOverlaySourcesAndLayers(): void {
    if (!this.map.getSource(SourceIds.PCI)) {
      this.map.addSource(SourceIds.PCI, {
        type: 'vector',
        tiles: ['https://data.geopf.fr/tms/1.0.0/PCI/{z}/{x}/{y}.pbf'],
        scheme: 'xyz',
      });
    }

    if (!this.map.getSource(SourceIds.RNB)) {
      this.map.addSource(SourceIds.RNB, {
        type: 'vector',
        tiles: ['https://rnb-api.beta.gouv.fr/api/alpha/tiles/shapes/{x}/{y}/{z}.pbf'],
        minzoom: MAP_CONFIG.RNB_MIN_ZOOM,
      });
    }

    for (const layer of parcelleOverlayLayers) {
      if (!this.map.getLayer(layer.id)) {
        this.map.addLayer(layer);
      }
    }
  }

  public enableInteractions(): void {
    if (this.mapLoaded()) {
      this.mapInteractionService.initHover();
      this.mapInteractionService.initClick((idu) => this.handleParcelleClick(idu));
      this.mapInteractionService.enableMapControls();
    }
  }

  public disableInteractions(): void {
    if (this.mapLoaded()) {
      this.mapInteractionService.disableInteractions();
      this.mapInteractionService.disableMapControls();
    }
  }

  /**
   * Reset la parcelle sélectionnée
   */
  public clearCurrentSelection(): void {
    if (this.mapLoaded()) {
      this._facade.setSelectedParcelle(null);
      this.mapLayerManagerService.clearSelectedParcelleStyle();
      this.mapLayerManagerService.removeClickedParcelleRnbLayer();
      this.mapLayerManagerService.removeClickedParcelleLabel();
    }
  }

  /**
   * Gère le clic sur une parcelle
   */
  private handleParcelleClick(idu: string): void {
    // Enlever les styles hover avant d'appliquer les styles de sélection
    this.mapInteractionService.clearHoverStyles();

    const parcelle = this.featureExtractService.getParcelleFromMap(idu);
    this._facade.setSelectedParcelle(parcelle);

    this.mapLayerManagerService.removeClickedParcelleRnbLayer();
    void this.highlightParcelleRnbs(idu);

    // Afficher le label avec les 4 derniers caractères de l'IDU
    const parcelleFeature = this.featureExtractService.getParcelleFeature(idu);
    this.mapLayerManagerService.updateClickedParcelleLabel(parcelleFeature);

    // Centrer la carte sur la parcelle avec un padding de 15 mètres
    if (parcelle?.geom) {
      const parcelCentroid = centroid(parcelle.geom);
      this.centerMap(parcelCentroid.geometry.coordinates as [number, number]);
    }
  }

  /**
   * Centre la carte sur des coordonnées données
   */
  public centerMap(coordinates: [number, number], zoom?: number): void {
    if (this.mapLoaded()) {
      this.lastCoordinates.set(coordinates);
      if (zoom !== undefined) {
        this.map.flyTo({
          center: coordinates,
          zoom,
          duration: MAP_CONFIG.FIT_BOUNDS_DURATION,
        });
      } else {
        const centerPoint = point(coordinates);
        const buffered = buffer(centerPoint, 15, { units: 'meters' });
        const bounds = bbox(buffered as AllGeoJSON);
        this.map.fitBounds(bounds as LngLatBoundsLike, {
          duration: MAP_CONFIG.FIT_BOUNDS_DURATION,
          maxZoom: MAP_CONFIG.MAX_ZOOM,
        });
      }
    }
  }

  public fitToGeometry(geometry: MultiPolygon): void {
    if (this.mapLoaded()) {
      const bounds = bbox(geometry as AllGeoJSON);
      this.map.fitBounds(bounds as LngLatBoundsLike, {
        padding: MAP_CONFIG.DEFAULT_PADDING,
        duration: MAP_CONFIG.FIT_BOUNDS_DURATION,
        maxZoom: MAP_CONFIG.MAX_ZOOM,
      });
    }
  }

  public destroy(): void {
    if (this.map) {
      this.mapInteractionService.disableInteractions();
      this.map.remove();
    }
  }
}
