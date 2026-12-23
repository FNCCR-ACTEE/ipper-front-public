import { Injectable } from '@angular/core';
import maplibregl, { LngLatBoundsLike } from 'maplibre-gl';
import { FeatureCollection } from 'geojson';
import { area, bbox, centroid, distance, featureCollection } from '@turf/turf';
import { ExtrusionLayer } from './extrusion-layer';
import { SITE_BASE_FILL_STYLE, SITE_BASE_LINE_STYLE } from './map.constants';

@Injectable()
export class MapSourcesService {
  private _map!: maplibregl.Map;
  private _extrusionLayer: ExtrusionLayer | null = null;

  get hasExtrusionLayer(): boolean {
    return !!this._extrusionLayer;
  }

  get extrusionLayer(): ExtrusionLayer {
    return this._extrusionLayer!;
  }

  init(map: maplibregl.Map): void {
    this._map = map;
  }

  resetBatimentsSource(batiments: FeatureCollection | null): void {
    if (batiments === null) return;

    if (this._map.getSource('batiments')) {
      if (this._map.getLayer('batiments-hit')) {
        this._map.removeLayer('batiments-hit');
      }
      if (this._extrusionLayer) {
        this._extrusionLayer.remove(this._map);
        this._extrusionLayer = null;
      }
      this._map.removeSource('batiments');
    }
    this._map.addSource('batiments', { type: 'geojson', data: batiments });
  }

  resetSitesSource(sites: FeatureCollection | null): void {
    if (sites === null) return;

    const bounds = bbox(this._filterFarMultiPolygons(sites, 100));
    if (bounds !== undefined) {
      this._map.fitBounds(bounds as LngLatBoundsLike, {
        duration: 0,
        padding: 30,
        maxZoom: 18,
      });
    }

    const existing = this._map.getSource('sites') as maplibregl.GeoJSONSource | undefined;
    if (existing) {
      existing.setData(sites);
      return;
    }
    this._map.addSource('sites', { type: 'geojson', data: sites });
  }

  async applyLayers(options: {
    interactive: boolean;
    onBatimentClick: (id: string) => void;
  }): Promise<void> {
    if (!this._map.getLayer('sites-line')) {
      this._map.addLayer(SITE_BASE_LINE_STYLE);
    }
    if (!this._map.getLayer('sites-fills')) {
      this._map.addLayer(SITE_BASE_FILL_STYLE);
    }
    if (!this._map.getLayer('batiments-hit')) {
      this._map.addLayer({
        id: 'batiments-hit',
        type: 'fill',
        source: 'batiments',
        paint: { 'fill-opacity': 0 },
      });
    }

    if (!this._extrusionLayer) {
      this._extrusionLayer = new ExtrusionLayer({
        source: 'batiments',
        id: 'batiments-fills',
        sunIntensity: 2,
        fillLightIntensity: 3,
        wallColor: '#f0f2f4',
        wireframeColor: '#3a485f',
        wireFrameThickness: 0.2,
        selectedColor: '#1453b8',
        wireFrameSelectedColor: '#003994',
        hoverColor: '#50658b',
        wireFrameHoverColor: '#242c38',
        interactive: options.interactive,
        hitLayerId: 'batiments-hit',
        onBatimentClick: options.onBatimentClick,
      });
      this._map.addLayer(this._extrusionLayer);
      await this._extrusionLayer.generateMeshesAsync();
    }
  }

  private _filterFarMultiPolygons(
    fc: FeatureCollection,
    maxDistanceKm = 100,
  ): FeatureCollection {
    if (!fc.features.length) return fc;

    const validFeatures = fc.features.filter((f) => {
      if (!f.geometry || !f.geometry.type || f.geometry.type === 'GeometryCollection') {
        return false;
      }
      const coords = (
        f.geometry as Exclude<typeof f.geometry, { type: 'GeometryCollection' }>
      ).coordinates;
      return coords && Array.isArray(coords) && coords.length > 0;
    });

    if (!validFeatures.length) {
      console.warn('No valid geometries found in feature collection');
      return fc;
    }

    const featuresWithArea = validFeatures.map((f) => ({ area: area(f), feature: f }));
    featuresWithArea.sort((a, b) => b.area - a.area);
    const mainCentroid = centroid(featuresWithArea[0].feature);

    const kept = validFeatures.filter((f) => {
      const dist = distance(mainCentroid, centroid(f), { units: 'kilometers' });
      return dist <= maxDistanceKm;
    });

    return featureCollection(kept);
  }
}
