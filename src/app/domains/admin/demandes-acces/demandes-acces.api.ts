import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, ResourceRef } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ApiBaseService } from '@core/services/api-base.service';
import { UserRole } from '@domains/authentication/authentication.models';
import { Tools } from '@shared/tools/tools';
import { EMPTY, expand, firstValueFrom, Observable, scan } from 'rxjs';
import {
  DemandeAcces,
  DemandeAccesTypeOrganisation,
  DemandesAccesCounts,
  DemandesAccesListParams,
  DemandesAccesResponse,
  emptyDemandesAccesCounts,
} from './demandes-acces.models';

const DEMANDES_ACCES_PAGE_SIZE = 100;

@Injectable({
  providedIn: 'root',
})
export class AdminDemandesAccesApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public createListResource(
    typeOrganisation: DemandeAccesTypeOrganisation,
  ): ResourceRef<DemandeAcces[]> {
    return rxResource<DemandeAcces[], unknown>({
      stream: () => this.streamDemandesAcces({ typeOrganisation }),
      defaultValue: [],
    });
  }

  public createUserDemandesResource(
    userId: () => string | undefined,
  ): ResourceRef<DemandeAcces[]> {
    return rxResource<DemandeAcces[], string | undefined>({
      params: userId,
      stream: ({ params }) =>
        this.streamDemandesAcces({ userId: params, typeOrganisation: 'private' }),
      defaultValue: [],
    });
  }

  public streamDemandesAcces(
    params: DemandesAccesListParams,
  ): Observable<DemandeAcces[]> {
    return this._fetchDemandesAccesPage(params, 1).pipe(
      expand((response, index) => {
        const nextPage = index + 2;
        return nextPage <= response.totalPages
          ? this._fetchDemandesAccesPage(params, nextPage)
          : EMPTY;
      }),
      scan<DemandesAccesResponse, DemandeAcces[]>(
        (demandes, response) => [...demandes, ...response.items],
        [],
      ),
    );
  }

  public async getDemandesAccesCounts(
    params: Pick<DemandesAccesListParams, 'typeOrganisation'> = {},
  ): Promise<DemandesAccesCounts> {
    const response = await firstValueFrom(
      this._httpClient.get<DemandesAccesResponse>(this._getApiUrl('demandes-acces'), {
        params: Tools.buildHttpParams({ ...params, page: 1, pageSize: 1 }),
      }),
    );
    return response.counts ?? emptyDemandesAccesCounts;
  }

  public acceptDemandeAcces(demandeId: string, role: UserRole): HttpMutationRequest {
    return {
      url: this._getApiUrl(`demandes-acces/${demandeId}/accept`),
      method: 'POST',
      body: { role },
    };
  }

  public refuseDemandeAcces(
    demandeId: string,
    refusalReason: string,
  ): HttpMutationRequest {
    return {
      url: this._getApiUrl(`demandes-acces/${demandeId}/refuse`),
      method: 'POST',
      body: { refusalReason },
    };
  }

  private _fetchDemandesAccesPage(
    params: DemandesAccesListParams,
    page: number,
  ): Observable<DemandesAccesResponse> {
    return this._httpClient.get<DemandesAccesResponse>(
      this._getApiUrl('demandes-acces'),
      {
        params: Tools.buildHttpParams({
          ...params,
          page,
          pageSize: DEMANDES_ACCES_PAGE_SIZE,
        }),
      },
    );
  }
}
