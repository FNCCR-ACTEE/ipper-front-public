import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { SiteStore } from '@domains/sites/sites.store';
import { Site } from '@domains/sites/sites.models';
import { Feature, FeatureCollection, Point } from 'geojson';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AdresseGeoResponse, AdresseSearchService } from './adresse-search.service';
import { ParcelleGeocodeService } from './parcelle-geocode.service';
import { getSiteLocationHint } from './site-location-hint.utils';

const GEOCODE_API_URL = 'https://data.geopf.fr/geocodage/completion';

export interface UnlocatedSitePointProperties {
  id: string;
  nom: string;
  label: string;
}

interface UnlocatedSiteLocation {
  id: string;
  nom: string;
  label: string;
  coords: [number, number];
}

@Injectable()
export class SiteProbableLocationService {
  private readonly _http = inject(HttpClient);
  private readonly _adresseSearch = inject(AdresseSearchService);
  private readonly _parcelleGeocode = inject(ParcelleGeocodeService);
  private readonly _siteStore = inject(SiteStore);

  private readonly _locations = signal<Map<string, UnlocatedSiteLocation>>(new Map());
  private _requestId = 0;

  readonly locations = this._locations.asReadonly();

  readonly points = computed<FeatureCollection<Point, UnlocatedSitePointProperties>>(
    () => {
      const locations = this._locations();
      const features: Feature<Point, UnlocatedSitePointProperties>[] = [];

      for (const location of locations.values()) {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: location.coords },
          properties: {
            id: location.id,
            nom: location.nom,
            label: location.label,
          },
        });
      }

      return {
        type: 'FeatureCollection',
        features,
      };
    },
  );

  constructor() {
    effect(() => {
      const sites = this._siteStore.sitesNotLocated();
      untracked(() => {
        void this._geocodeSites(sites);
      });
    });
  }

  locationForSite(siteId: string): [number, number] | null {
    return this._locations().get(siteId)?.coords ?? null;
  }

  private async _geocodeSites(sites: Site[]): Promise<void> {
    const requestId = ++this._requestId;

    const entries = await Promise.all(
      sites.map((site) => this._resolveSiteLocation(site)),
    );

    if (requestId !== this._requestId) {
      return;
    }

    const map = new Map<string, UnlocatedSiteLocation>();
    for (const entry of entries) {
      if (entry) {
        map.set(entry.id, entry);
      }
    }
    this._locations.set(map);
  }

  private async _resolveSiteLocation(site: Site): Promise<UnlocatedSiteLocation | null> {
    const label = getSiteLocationHint(site);
    const addressQuery = this._adresseSearch.buildSearchQuery(site);

    if (addressQuery?.trim()) {
      const coords = await this._geocodeAddress(addressQuery);
      if (coords) {
        return { id: site.id, nom: site.nom, label, coords };
      }
    }

    const parcelCoords = await this._parcelleGeocode.geocodeSite(site);
    if (parcelCoords) {
      return { id: site.id, nom: site.nom, label, coords: parcelCoords };
    }

    return null;
  }

  private async _geocodeAddress(query: string): Promise<[number, number] | null> {
    try {
      const response = await firstValueFrom(
        this._http.get<{ results: AdresseGeoResponse[] }>(GEOCODE_API_URL, {
          params: { text: query },
        }),
      );
      const first = response.results[0];
      if (!first) {
        return null;
      }
      return [first.x, first.y];
    } catch {
      return null;
    }
  }
}
