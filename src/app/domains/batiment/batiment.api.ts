import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, ResourceRef } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  BatimentListPerSite,
  BatimentsResponse,
  SitesWithBatimentsResponse,
  UpdateBatimentPayload,
} from '@domains/batiment/batiment.model';
import { map, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class BatimentApiService {
  private _httpClient = inject(HttpClient);
  private _getApiUrl = ApiBaseService.buildApiUrl;

  public createSiteBatimentsResource(
    siteId: () => string | undefined,
  ): ResourceRef<BatimentListPerSite | undefined> {
    return rxResource({
      params: siteId,
      stream: ({ params }) =>
        this.getBatiments$(params).pipe(
          map((response): BatimentListPerSite => ({
            id: params,
            batiments: response.items,
          })),
        ),
    });
  }

  public createAllBatimentsResource(
    opId: () => string | undefined,
  ): ResourceRef<BatimentListPerSite[] | undefined> {
    return rxResource({
      params: opId,
      stream: ({ params }) => this.getSitesWithBatiments$(params),
    });
  }

  public getBatiments$(siteId: string): Observable<BatimentsResponse> {
    return this._httpClient.get<BatimentsResponse>(this._getApiUrl('batiments'), {
      params: { siteId },
    });
  }

  public getSitesWithBatiments$(opId: string): Observable<BatimentListPerSite[]> {
    return this._httpClient
      .get<SitesWithBatimentsResponse>(this._getApiUrl('sites'), {
        params: { opId, withBatiments: true, includeEmprises: false },
      })
      .pipe(
        map((response) =>
          response.items.flatMap(({ id, batiments }) =>
            batiments ? [{ id, batiments }] : [],
          ),
        ),
      );
  }

  public updateBatiment(payload: UpdateBatimentPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl(`batiments/${payload.id}`),
      method: 'PATCH',
      body: payload,
    };
  }
}
