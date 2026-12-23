import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Site } from '@domains/sites/sites.models';
import { FeatureCollection, Point } from 'geojson';
import { firstValueFrom } from 'rxjs';
import {
  getSiteParcelleReferences,
  parseReferenceCadastrale,
} from './parcelle-geocode.utils';

const PARCEL_GEOCODE_API_URL = 'https://data.geopf.fr/geocodage/search';

@Injectable()
export class ParcelleGeocodeService {
  private readonly _http = inject(HttpClient);

  async geocodeReference(referenceCadastrale: string): Promise<[number, number] | null> {
    const params = parseReferenceCadastrale(referenceCadastrale);
    if (!params) {
      return null;
    }

    try {
      const response = await firstValueFrom(
        this._http.get<FeatureCollection<Point>>(PARCEL_GEOCODE_API_URL, {
          params: {
            index: 'parcel',
            departmentcode: params.departmentcode,
            municipalitycode: params.municipalitycode,
            section: params.section,
            number: params.number,
          },
        }),
      );

      const coordinates = response.features[0]?.geometry?.coordinates;
      if (!coordinates || coordinates.length < 2) {
        return null;
      }

      return [coordinates[0], coordinates[1]];
    } catch {
      return null;
    }
  }

  async geocodeSite(site: Site): Promise<[number, number] | null> {
    for (const reference of getSiteParcelleReferences(site)) {
      const coords = await this.geocodeReference(reference);
      if (coords) {
        return coords;
      }
    }

    return null;
  }
}
