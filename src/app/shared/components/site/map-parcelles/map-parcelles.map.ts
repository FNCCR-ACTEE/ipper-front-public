import { computed, effect, inject, Injectable, signal } from '@angular/core';
import maplibregl, { LngLatBoundsLike } from 'maplibre-gl';
import {
  centroid,
  point,
  buffer,
  bbox,
  type AllGeoJSON,
  featureCollection,
} from '@turf/turf';
import { COMMON_MAP_CONFIG } from '@shared/components/map/map.service';
import { Parcelle } from '@domains/sites/site-creation.models';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import { parcellesLayers } from './map/layers';
import { FeatureExtractService } from './map/services/feature-extract.service';
import { MapLayerManagerService } from './map/services/map-layer-manager.service';
import { MapInteractionService } from './map/services/map-interaction.service';
import { ParcelleMarkerService } from './map/services/parcelle-marker.service';
import { MAP_CONFIG } from './map/constants/map-config';
import { MapParcellesContext } from './map/map-parcelles.context';

@Injectable()
export class DefinitionParcelleMap {
  private readonly _parcelleRnbsStore = inject(ParcelleRnbsStore);
  private readonly _context = inject(MapParcellesContext);
  private readonly featureExtractService = inject(FeatureExtractService);
  private readonly mapLayerManagerService = inject(MapLayerManagerService);
  private readonly mapInteractionService = inject(MapInteractionService);
  private readonly parcelleMarkerService = inject(ParcelleMarkerService);

  public readonly selectedParcelle = signal<Parcelle | null>(null);
  public readonly mapLoaded = signal<boolean>(false);
  public readonly lastCoordinates = signal<[number, number] | null>(null);

  public map!: maplibregl.Map;

  private readonly _selectedParcelleRnbIds = computed(() => {
    const parcelleId = this.selectedParcelle()?.id;
    if (!parcelleId) return [];
    const rnbs = this._parcelleRnbsStore.rnbsByParcelle()[parcelleId] ?? [];
    return rnbs.map((rnb) => rnb.rnbId);
  });

  constructor() {
    effect(() => this.refreshSelectedParcelles());

    effect(() => {
      const rnbIds = this._selectedParcelleRnbIds();
      if (this.mapLoaded()) {
        this.mapLayerManagerService.updateClickedParcelleRnbLayer(rnbIds);
      }
    });

    effect(() => {
      const parcelle = this.selectedParcelle();
      if (this.map && parcelle) {
        this.mapLayerManagerService.updateSelectedParcelleStyle(parcelle.id);
      }
    });
  }

  /**
   * Initialisation de la carte
   */
  public init(element: HTMLElement): void {
    this.map = new maplibregl.Map({
      ...COMMON_MAP_CONFIG,
      container: element,
      style: {
        version: 8,
        glyphs:
          'https://data.geopf.fr/annexes/ressources/vectorTiles/fonts/{fontstack}/{range}.pbf',
        sprite:
          'https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN/sprite/PlanIgn-Gris',
        sources: {
          plan_ign: {
            type: 'vector',
            tiles: ['https://data.geopf.fr/tms/1.0.0/PLAN.IGN/{z}/{x}/{y}.pbf'],
          },
          pci: {
            type: 'vector',
            tiles: ['https://data.geopf.fr/tms/1.0.0/PCI/{z}/{x}/{y}.pbf'],
            scheme: 'xyz',
          },
          rnb: {
            type: 'vector',
            tiles: [
              'https://rnb-api.beta.gouv.fr/api/alpha/tiles/shapes/{x}/{y}/{z}.pbf',
            ],
            minzoom: MAP_CONFIG.RNB_MIN_ZOOM,
          },
        },
        layers: [...parcellesLayers],
      },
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

    // S'assurer que les layers prioritaires sont au-dessus après l'initialisation
    this.map.once('load', () => {
      this.mapLoaded.set(true);
      this.enableInteractions();
      this.mapLayerManagerService.ensureTopLayersOnTop();
    });
    this.map.on('idle', () => this.resolvePendingParcelles());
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

  public clearCurrentSelection(): void {
    if (this.mapLoaded()) {
      this.selectedParcelle.set(null);
      this.mapLayerManagerService.clearSelectedParcelleStyle();
      this.mapLayerManagerService.removeClickedParcelleLabel();
    }
  }

  /**
   * Met à jour le layer des parcelles ajoutées dans le formulaire
   */
  private async refreshSelectedParcelles(): Promise<void> {
    const siteShape = this._context.siteShape();
    const rnbFeatures = this._context.rnbFeatures();

    if (!this.mapLoaded()) {
      return;
    }

    this.mapLayerManagerService.updateSelectedParcellesLayers(siteShape);
    this.mapLayerManagerService.updateSelectedRnbLayer(featureCollection(rnbFeatures));

    // Met à jour les marqueurs
    this.parcelleMarkerService.updateParcelleMarkers(siteShape);
  }

  /**
   * Extrait des tuiles la géométrie des parcelles dont seule la référence est connue
   * (ex : parcelles d'un site existant). Les tuiles n'étant disponibles qu'une fois
   * chargées, la résolution est retentée à chaque fin de rendu de la carte.
   */
  private resolvePendingParcelles(): void {
    const resolved = this._context
      .pendingParcelles()
      .map((reference) => this.featureExtractService.getParcelleFromMap(reference))
      .filter((parcelle) => parcelle !== null);

    if (resolved.length > 0) {
      this._context.parcellesResolved.emit(resolved);
    }
  }

  private handleParcelleClick(idu: string): void {
    this.mapInteractionService.clearHoverStyles();

    const parcelle = this.featureExtractService.getParcelleFromMap(idu);
    this.selectedParcelle.set(parcelle);
    this._context.parcelleClicked.emit();

    this._parcelleRnbsStore.loadForParcelles([idu]);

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
  public centerMap(coordinates: [number, number]): void {
    if (this.mapLoaded()) {
      this.lastCoordinates.set(coordinates);
      const centerPoint = point(coordinates);
      const buffered = buffer(centerPoint, 15, { units: 'meters' });
      const bounds = bbox(buffered as AllGeoJSON);
      this.map.fitBounds(bounds as LngLatBoundsLike, {
        duration: MAP_CONFIG.FIT_BOUNDS_DURATION,
        maxZoom: MAP_CONFIG.MAX_ZOOM,
      });
    }
  }

  public fitToParcelles(siteShape: AllGeoJSON): void {
    if (this.mapLoaded()) {
      const bounds = bbox(siteShape);
      this.lastCoordinates.set([
        (bounds[0] + bounds[2]) / 2,
        (bounds[1] + bounds[3]) / 2,
      ]);
      this.map.fitBounds(bounds as LngLatBoundsLike, {
        padding: MAP_CONFIG.FIT_PARCELLES_PADDING,
        duration: MAP_CONFIG.FIT_BOUNDS_DURATION,
        maxZoom: MAP_CONFIG.MAX_ZOOM,
      });
    }
  }

  /**
   * Nettoie les ressources de la carte avant destruction
   */
  public destroy(): void {
    if (this.map) {
      this.mapInteractionService.disableInteractions();
      this.map.remove();
    }
  }
}
