import { Injectable, signal } from '@angular/core';
import { Feature, MultiPolygon } from 'geojson';
import maplibregl from 'maplibre-gl';
import { center } from '@turf/turf';
import { FeatureProperties, LayerKey } from '@domains/sites/site-creation.models';

const DEFAULT_BUILDING_COLOR = '#cccccc';

@Injectable()
export class DefinitionBatimentsMapMarkersService {
  private _map!: maplibregl.Map;
  private _mapLoaded = signal<boolean>(false);
  private _batimentMarkers: maplibregl.Marker[] = [];
  private _dissociatedBuildingsMarkers: maplibregl.Marker[] = [];

  /**
   * Initialise le service avec l'instance de la carte
   */
  public initialize(map: maplibregl.Map): void {
    this._map = map;
    this._map.on('load', () => {
      this._mapLoaded.set(true);
    });
  }

  /**
   * Ajoute les marqueurs d'un bâtiment (numéroté) ou des RNB dissociés (marqueur barré)
   */
  public addMarkersForBatiment(
    batiment: Feature<MultiPolygon, FeatureProperties>[],
    key: LayerKey,
    colorIndex?: number,
    buildingColors?: Map<string, string>,
  ): void {
    if (!this._mapLoaded()) {
      console.error('Cannot add markers: map is not initialized');
      return;
    }
    const isDissociated = key === 'dissociated';

    batiment.forEach((feature, featureIndex) => {
      const [lng, lat] = feature.properties.point
        ? feature.properties.point.coordinates
        : center(feature).geometry.coordinates;

      if (typeof lng !== 'number' || typeof lat !== 'number') {
        console.warn(
          `Invalid coordinates for feature ${featureIndex} in building ${key}`,
        );
        return;
      }

      const el = isDissociated
        ? this.createDissociatedMarkerElement()
        : this.createBatimentMarkerElement(
            buildingColors?.get(String(key)) ?? DEFAULT_BUILDING_COLOR,
            (colorIndex ?? 0) + 1,
          );

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(this._map);

      if (isDissociated) {
        this._dissociatedBuildingsMarkers.push(marker);
      } else {
        this._batimentMarkers.push(marker);
      }
    });
  }

  private createBatimentMarkerElement(color: string, label: number): HTMLElement {
    const el = document.createElement('div');
    el.className = 'batiment-marker';
    el.style.background = color;
    el.style.pointerEvents = 'none';
    el.textContent = String(label);
    return el;
  }

  private createDissociatedMarkerElement(): HTMLElement {
    const el = document.createElement('div');
    el.className = 'dissociated-marker';
    el.style.pointerEvents = 'none';
    return el;
  }

  /**
   * Supprime tous les marqueurs de la carte
   */
  public clearMarkers(): void {
    this._dissociatedBuildingsMarkers.forEach((marker) => marker.remove());
    this._batimentMarkers.forEach((marker) => {
      marker.remove();
    });
    this._batimentMarkers = [];
    this._dissociatedBuildingsMarkers = [];
  }
}
