import { computed, Injectable, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Site } from '@domains/sites/sites.models';

export interface AdresseGeoResponse {
  x: number; // longitude WGS84
  y: number; // latitude WGS84
  fulltext: string;
  city: string;
  zipcode: string;
  street: string;
  country: string;
  classification: number;
  kind: string;
}

const API_URL = 'https://data.geopf.fr/geocodage/completion';

@Injectable()
export class AdresseSearchService {
  public readonly searchQuery = signal('');
  private readonly _geocodeQuery = signal<string | null>(null);

  readonly searchResource = httpResource<{ results: AdresseGeoResponse[] }>(
    () =>
      this.searchQuery().length > 3
        ? { url: API_URL, params: { text: this.searchQuery() } }
        : undefined,
    { defaultValue: { results: [] } },
  );

  readonly searchResults = computed(() =>
    this.searchResource.hasValue() ? this.searchResource.value().results : [],
  );

  readonly geocodeResource = httpResource<{ results: AdresseGeoResponse[] }>(() =>
    this._geocodeQuery()
      ? { url: API_URL, params: { text: this._geocodeQuery()! } }
      : undefined,
  );

  readonly geocodeCoords = computed<[number, number] | null>(() => {
    const first = this.geocodeResource.hasValue()
      ? this.geocodeResource.value().results[0]
      : undefined;
    return first ? [first.x, first.y] : null;
  });

  setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }

  setGeocodeQuery(query: string | null): void {
    this._geocodeQuery.set(query);
  }

  buildSearchQuery(site: Site): string | null {
    if (site.adressePrincipale) {
      return AdressesUtils.formatAdresse(site.adressePrincipale);
    }
    if (site.adresseImport) {
      return AdressesUtils.formatAdresseFromImport(site.adresseImport);
    }
    if (site.parcellesImport?.trim()) {
      return site.parcellesImport.split(/[,;]/)[0]?.trim() ?? null;
    }
    return null;
  }
}
