import { effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Feature, FeatureCollection, GeoJsonProperties, MultiPolygon } from 'geojson';
import maplibregl, { LngLatBoundsLike } from 'maplibre-gl';
import { buffer, bbox, type AllGeoJSON, featureCollection } from '@turf/turf';
import { COMMON_MAP_CONFIG } from '@shared/components/map/map.service';
import { FeatureProperties, LayerKey } from '@domains/sites/site-creation.models';
import { DefinitionBatimentsMapInteractionService } from './map/map-interactions.service';
import { DefinitionBatimentsMapMarkersService } from './map/map-markers.service';
import { DefinitionBatimentsMapLayersService } from './map/map-layers.service';
import { MapBatimentsContext } from './map/map-batiments.context';

@Injectable()
export class DefinitionBatimentsMap {
  private _context = inject(MapBatimentsContext);
  private _layersService = inject(DefinitionBatimentsMapLayersService);
  private _interactionsService = inject(DefinitionBatimentsMapInteractionService);
  private _markersService = inject(DefinitionBatimentsMapMarkersService);

  public mapLoaded = signal<boolean>(false);
  public useMergedMap = signal<boolean>(false);
  private _map!: maplibregl.Map;
  private _batimentSources = signal<string[]>([]);
  private _dissociatedBuildingsSource = signal<string | undefined>(undefined);

  constructor() {
    // Effect pour gérer le hover
    effect(() => {
      const hoveredBuilding = this._context.hoveredRnb();
      untracked(() => {
        this._interactionsService.updateFeatureState(
          hoveredBuilding,
          'hover',
          this._interactionsService.hoveredState,
        );
      });
    });

    // Effect pour gérer les changements de géométries (bâtiments)
    effect(() => {
      const buildings = this._context.featureList();

      untracked(() => {
        if (this.mapLoaded()) {
          this.generateBuildingsSources(buildings);
        }
      });
    });

    // Effect pour gérer les changements de sélection
    effect(() => {
      const selectedBatiment = this._context.selectedBatiment();
      const selectedRnb = this._context.selectedRnb();

      untracked(() => {
        this.setFeatureState(selectedBatiment, selectedRnb);
      });
    });
  }

  setFeatureState(selectedBatiment: LayerKey | null, selectedRnb: string | null): void {
    const useMerged = this.useMergedMap();
    const sources = this._batimentSources();
    const featureId: string | LayerKey | null = useMerged
      ? selectedBatiment
      : selectedRnb;

    if (sources.length === 0 || featureId === null) {
      this._interactionsService.clearFeatureState(
        'select',
        this._interactionsService.selectedState,
      );
      return;
    }

    this._interactionsService.updateFeatureState(
      String(featureId),
      'select',
      this._interactionsService.selectedState,
    );

    // Désactiver le hover quand on sélectionne
    if (featureId !== null && featureId !== 'null') {
      this._interactionsService.clearFeatureState(
        'hover',
        this._interactionsService.hoveredState,
      );
    }
  }

  init(
    container: HTMLElement,
    siteShape: FeatureCollection<MultiPolygon, GeoJsonProperties>,
    buildings: Map<LayerKey, Feature<MultiPolygon, FeatureProperties>[]>,
  ): void {
    this._map = new maplibregl.Map({
      ...COMMON_MAP_CONFIG,
      container: container,
      style: '/data/uni.json',
      scrollZoom: false,
      boxZoom: false,
      dragPan: false,
      keyboard: false,
      doubleClickZoom: false,
      touchZoomRotate: false,
      cooperativeGestures: false,
    });

    this._map.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this._layersService.initialize(this._map);
    this._interactionsService.initialize(
      this._map,
      this._batimentSources,
      this._dissociatedBuildingsSource,
      this.useMergedMap,
    );
    this._markersService.initialize(this._map);

    this._map.on('load', async () => {
      const image = await this._map.loadImage('images/pattern-dissociated.gif');
      this._map.addImage('site-pattern', image.data, { pixelRatio: 4 });
      this.mapLoaded.set(true);
      this._layersService.addSiteLayers(siteShape);
      this.generateBuildingsSources(buildings);
    });
  }

  private removeBuildingSources(): void {
    const buildingSources = this._batimentSources();
    buildingSources.forEach((source) => {
      this._layersService.removeLayers(source);
      if (this._map.getSource(source)) {
        this._map.removeSource(source);
      }
      this._markersService.clearMarkers();
    });
    this._batimentSources.set([]);
  }

  private removeDissociatedBuildingSource(): void {
    const dissociatedBuildingsSource = this._dissociatedBuildingsSource();
    if (dissociatedBuildingsSource !== undefined) {
      this._layersService.removeLayers(dissociatedBuildingsSource);
      if (this._map.getSource(dissociatedBuildingsSource)) {
        this._map.removeSource(dissociatedBuildingsSource);
      }
    }
    this._dissociatedBuildingsSource.set(undefined);
  }

  /**
   * Génère une source par bâtiment et y affecte les layers
   */
  public generateBuildingsSources(
    buildings: Map<LayerKey, Feature<MultiPolygon, FeatureProperties>[]>,
  ): void {
    if (!this.mapLoaded()) {
      console.error('Cannot generate buildings sources: map is not initialized');
      return;
    }

    this._interactionsService.removeAllHandlers();
    this._interactionsService.removeAllFeatureState();
    this.removeDissociatedBuildingSource();
    this.removeBuildingSources();

    const newBatimentSources: string[] = [];
    const useMerged = this.useMergedMap();
    let colorIndex = 0;

    buildings.forEach((building, key) => {
      const sourceId = String(key);

      if (!sourceId) {
        return;
      }
      newBatimentSources.push(sourceId);

      // En mode fusionné, mettre à jour l'ID de la feature pour correspondre à la clé
      if (useMerged && building.length > 0) {
        building[0].properties.id = String(key);
      }

      this._map.addSource(sourceId, {
        type: 'geojson',
        data: featureCollection(building),
        promoteId: 'id',
      });

      if (key !== 'dissociated') {
        this._layersService.addBuildingLayer(
          sourceId,
          key,
          this._context.buildingColors(),
        );
        this._markersService.addMarkersForBatiment(
          building,
          key,
          colorIndex,
          this._context.buildingColors(),
        );
        colorIndex++;
      } else {
        this._layersService.addBuildingLayer(sourceId, key);
        this._markersService.addMarkersForBatiment(building, key);
      }

      this._interactionsService.setupHoverEffects(sourceId);
      this._interactionsService.setupClickEffects(sourceId);
    });

    this._batimentSources.set(newBatimentSources);
    const selectedBatiment = this._context.selectedBatiment();
    const selectedRnb = this._context.selectedRnb();
    this.setFeatureState(selectedBatiment, selectedRnb);
  }

  public centerMap(
    siteShape: FeatureCollection<MultiPolygon, GeoJsonProperties> | null | undefined,
  ): void {
    if (siteShape !== undefined && siteShape !== null) {
      const buffered = buffer(siteShape, 15, { units: 'meters' });
      const bounds = bbox(buffered as AllGeoJSON);
      this._map.fitBounds(bounds as LngLatBoundsLike, {
        duration: 0,
      });
    } else {
      console.warn('No site shape to center the map');
    }
  }

  /**
   * Nettoie les ressources de la carte avant destruction
   */
  public destroy(): void {
    if (this._map) {
      this._interactionsService.removeAllHandlers();
      this._interactionsService.removeAllFeatureState();
      this._map.remove();
    }
  }
}
