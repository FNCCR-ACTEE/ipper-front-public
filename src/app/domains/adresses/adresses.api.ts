import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  ADRESSE_SUGGESTIONS_LIMIT,
  AdresseSuggestion,
  AdresseSuggestionsResponse,
  BAN_SEARCH_LIMIT,
  BanSearchResponse,
  RNB,
} from '@domains/adresses/adresses.models';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { AdresseBan } from '@domains/sites/site-creation.models';
import { lastValueFrom, map } from 'rxjs';

const BAN_SEARCH_API_URL = 'https://data.geopf.fr/geocodage/search';

@Injectable({
  providedIn: 'root',
})
export class AdressesApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public getAdresses(rnbIds: string[]): Promise<RNB[]> {
    let params = '?';
    rnbIds.forEach((rnb, index) => {
      params += `rnbId=${rnb}`;
      if (index < rnbIds.length - 1) {
        params += '&';
      }
    });

    return lastValueFrom(
      this._httpClient
        .get<{ items: RNB[] }>(this._getApiUrl('referentiel/rnbs'), {
          params: new HttpParams({ fromString: params }),
        })
        .pipe(map((result) => result.items)),
    );
  }

  public getRnbsByParcelle(reference: string): Promise<RNB[]> {
    return lastValueFrom(
      this._httpClient
        .get<{ items: RNB[] }>(this._getApiUrl('referentiel/rnbs'), {
          params: new HttpParams().set('parcelle', reference),
        })
        .pipe(map((result) => result.items)),
    );
  }

  public getAdresseSuggestions(
    query: { rnbIds: string[] } | { references: string[] },
  ): Promise<AdresseSuggestion[]> {
    let params = new HttpParams().set('limit', String(ADRESSE_SUGGESTIONS_LIMIT));
    if ('rnbIds' in query) {
      for (const rnbId of query.rnbIds) {
        params = params.append('rnbId', rnbId);
      }
    } else {
      for (const reference of query.references) {
        params = params.append('reference', reference);
      }
    }

    return lastValueFrom(
      this._httpClient
        .get<AdresseSuggestionsResponse>(
          this._getApiUrl('referentiel/adresses/suggestions'),
          { params },
        )
        .pipe(map((result) => result.items ?? [])),
    );
  }

  public searchBanAdresses(text: string): Promise<AdresseBan[]> {
    const params = new HttpParams()
      .set('q', text)
      .set('index', 'address')
      .set('type', 'housenumber')
      .set('autocomplete', '1')
      .set('limit', String(BAN_SEARCH_LIMIT));

    return lastValueFrom(
      this._httpClient
        .get<BanSearchResponse>(BAN_SEARCH_API_URL, { params })
        .pipe(map((response) => AdressesUtils.toBanAdresses(response))),
    );
  }
}
