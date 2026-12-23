import { Injectable } from '@angular/core';
import maplibregl, { LngLatLike, Marker } from 'maplibre-gl';
import { FeatureCollection } from 'geojson';
import { centerOfMass } from '@turf/turf';
import { BatimentMapMarker } from '@domains/batiment/batiment.model';

@Injectable()
export class MapMarkersService {
  private _map!: maplibregl.Map;
  private _batimentFeatures: FeatureCollection | null = null;
  private _markers: { id: string; marker: Marker; element: HTMLElement }[] = [];

  get markers(): { id: string; marker: Marker; element: HTMLElement }[] {
    return this._markers;
  }

  init(map: maplibregl.Map): void {
    this._map = map;
  }

  setBatimentFeatures(features: FeatureCollection | null): void {
    this._batimentFeatures = features;
  }

  clearMarkers(): void {
    this._markers.forEach(({ marker }) => marker.remove());
    this._markers = [];
  }

  addMarkers(onBatimentClick?: (id: string) => void): void {
    if (!this._batimentFeatures) return;

    this._batimentFeatures.features.forEach((f) => {
      const markerData = (f.properties as Record<string, unknown> | null)?.['marker'] as
        | BatimentMapMarker
        | undefined;
      if (!markerData) return;

      const el = document.createElement('div');
      el.classList.add('map-marker');
      if (markerData.sublabel) {
        el.innerHTML = `<div class="map-marker-index map-marker-index-selected">${markerData.label}</div>
        <div class="map-marker-index map-marker-subLabel">${markerData.sublabel}</div>`;
      } else {
        el.innerHTML = `<div class="map-marker-index">${markerData.label}</div>`;
      }
      if (onBatimentClick) {
        el.classList.add('interactive');
        el.addEventListener('click', () => onBatimentClick(String(f.id)));
      }
      const coordinates = centerOfMass(f.geometry).geometry.coordinates;
      const mapMarker = new maplibregl.Marker({ element: el })
        .setLngLat(coordinates as LngLatLike)
        .addTo(this._map);
      this._markers.push({ id: String(f.id), marker: mapMarker, element: el });
    });
  }
}
