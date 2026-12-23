import { Injectable, signal } from '@angular/core';
import { FeatureCollection, GeoJsonProperties, MultiPolygon } from 'geojson';
import { LayerKey } from '@domains/sites/site-creation.models';

const DEFAULT_BUILDING_COLOR = '#cccccc';

@Injectable()
export class DefinitionBatimentsMapLayersService {
  private _map!: maplibregl.Map;
  private _mapLoaded = signal<boolean>(false);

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
   * Ajoute de manière dynamique un layer de bâtiment
   */
  public addBuildingLayer(
    sourceId: string,
    key: LayerKey,
    buildingColors?: Map<string, string>,
  ): void {
    if (!this._mapLoaded()) {
      console.error('Cannot add building layer: map is not initialized');
      return;
    }

    if (key !== 'dissociated') {
      this._map.addLayer({
        id: `${sourceId}-fill`,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-color': [
            'case',
            ['==', ['feature-state', 'hover'], true],
            '#ffffff',
            ['==', ['feature-state', 'select'], true],
            'rgb(233,239,250)',
            buildingColors?.get(sourceId) ?? DEFAULT_BUILDING_COLOR,
          ],
        },
      });
      this._map.addLayer({
        id: `${sourceId}-line`,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': [
            'case',
            ['==', ['feature-state', 'hover'], true],
            '#000000',
            ['==', ['feature-state', 'select'], true],
            'rgb(37,103,203)',
            '#000',
          ],
          'line-width': [
            'case',
            ['==', ['feature-state', 'hover'], true],
            2.5,
            ['==', ['feature-state', 'select'], true],
            2.5,
            1,
          ],
        },
      });
    } else {
      this._map.addLayer({
        id: `${sourceId}-line`,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': [
            'case',
            ['==', ['feature-state', 'hover'], true],
            '#000000',
            ['==', ['feature-state', 'select'], true],
            'rgb(37,103,203)',
            '#000',
          ],
          'line-width': [
            'case',
            ['==', ['feature-state', 'hover'], true],
            5,
            ['==', ['feature-state', 'select'], true],
            5,
            1,
          ],
        },
      });
      this._map.addLayer({
        id: `${sourceId}-fill`,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-pattern': 'site-pattern',
        },
      });
    }
  }

  /**
   * Ajoute les layers aux bâtiments dissociés
   */
  public addDissociatedLayers(sourceId: string): void {
    this._map.addLayer({
      id: `${sourceId}-line`,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': [
          'case',
          ['==', ['feature-state', 'hover'], true],
          '#000000',
          ['==', ['feature-state', 'select'], true],
          'rgb(37,103,203)',
          '#000',
        ],
        'line-width': [
          'case',
          ['==', ['feature-state', 'hover'], true],
          5,
          ['==', ['feature-state', 'select'], true],
          5,
          1,
        ],
      },
    });
    this._map.addLayer({
      id: `${sourceId}-fill`,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-pattern': 'site-pattern',
      },
    });
  }

  /**
   * Ajoute les layers du site
   */
  public addSiteLayers(
    siteShape: FeatureCollection<MultiPolygon, GeoJsonProperties>,
  ): void {
    if (!this._mapLoaded()) {
      return;
    }
    this._map.addSource('site', {
      type: 'geojson',
      data: siteShape,
    });

    this._map.addLayer({
      id: 'site-line',
      type: 'line',
      source: 'site',
      paint: {
        'line-color': 'rgb(13, 128, 98)',
        'line-width': 2,
      },
    });

    this._map.addLayer({
      id: 'site-fill',
      type: 'fill',
      source: 'site',
      paint: {
        'fill-color': 'rgb(224, 237, 231)',
      },
    });
  }

  /**
   * Supprime les layers d'une source
   */
  public removeLayers(source: string): void {
    if (this._map.getLayer(`${source}-line`)) {
      this._map.removeLayer(`${source}-line`);
    }
    if (this._map.getLayer(`${source}-fill`)) {
      this._map.removeLayer(`${source}-fill`);
    }
  }
}
