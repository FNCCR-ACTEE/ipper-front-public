import { Injectable } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { center } from '@turf/turf';
import { FeatureCollection, MultiPolygon } from 'geojson';
import { MAP_CONFIG } from '../constants/map-config';

@Injectable()
export class ParcelleMarkerService {
  private map!: maplibregl.Map;
  private parcelleMarkers: maplibregl.Marker[] = [];
  private siteMarkers: maplibregl.Marker[] = [];

  initialize(map: maplibregl.Map): void {
    this.map = map;
  }

  updateParcelleMarkers(
    selectedParcelles: FeatureCollection<MultiPolygon, { parcelleId: string }>,
  ): void {
    this.clearMarkers();

    selectedParcelles.features.forEach((parcelle) => {
      const centerPoint = center(parcelle.geometry);
      const [lng, lat] = centerPoint.geometry.coordinates;

      const el = document.createElement('div');
      el.className = 'parcelle-marker';
      el.innerHTML = `<i class="ipper-i-check-line"></i>${parcelle.properties.parcelleId.slice(-MAP_CONFIG.PARCELLE_MARKER_CHARS)}`;

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(this.map);
      this.parcelleMarkers.push(marker);
    });
  }

  clearMarkers(): void {
    this.parcelleMarkers.forEach((marker) => marker.remove());
    this.parcelleMarkers = [];
  }

  updateLocalizedSiteMarkers(sites: { emprise: MultiPolygon; nom: string }[]): void {
    this.clearSiteMarkers();

    sites.forEach((site) => {
      const centerPoint = center(site.emprise);
      const [lng, lat] = centerPoint.geometry.coordinates;

      const el = document.createElement('div');
      el.className = 'parcelle-marker-localized';
      el.innerHTML = `<i class="ipper-i-check-line"></i>`;

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(this.map);
      this.siteMarkers.push(marker);
    });
  }

  clearSiteMarkers(): void {
    this.siteMarkers.forEach((marker) => marker.remove());
    this.siteMarkers = [];
  }
}
