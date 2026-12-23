import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, resource, ResourceRef } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ApiBaseService } from '@core/services/api-base.service';
import { AdminDemandesAccesApiService } from '@domains/admin/demandes-acces/demandes-acces.api';
import {
  DemandesAccesPendingCounts,
  UNKNOWN_PENDING_COUNTS,
} from '@domains/admin/demandes-acces/demandes-acces.models';
import { TypeOP } from '@domains/op/op.models';
import { Tools } from '@shared/tools/tools';
import { EMPTY, expand, firstValueFrom, Observable, scan } from 'rxjs';
import {
  CreateDemandeCreationOpPayload,
  DemandeCreationOp,
  DemandeCreationOpState,
  DemandesCreationOpCounts,
  DemandesCreationOpResponse,
  emptyDemandesCreationOpCounts,
} from './demandes-ajout.models';

const DEMANDES_CREATION_OP_PAGE_SIZE = 100;

@Injectable({
  providedIn: 'root',
})
export class AdminDemandesAjoutApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public createListResource(): ResourceRef<DemandeCreationOp[]> {
    return rxResource<DemandeCreationOp[], unknown>({
      stream: () => this.streamDemandesCreationOp(),
      defaultValue: [],
    });
  }

  /**
   * Compteur du menu admin : créations d'OP publics en attente
   * et demandes d'accès des organismes privés.
   */
  public createPendingCountsResource(): ResourceRef<DemandesAccesPendingCounts> {
    const accesApi = inject(AdminDemandesAccesApiService);
    return resource<DemandesAccesPendingCounts, unknown>({
      loader: async () => {
        const [creationCounts, privateCounts] = await Promise.all([
          this.getDemandesCreationOpCounts(),
          accesApi.getDemandesAccesCounts({ typeOrganisation: 'private' }),
        ]);
        return {
          public: creationCounts.pending,
          private: privateCounts.pending,
        };
      },
      defaultValue: UNKNOWN_PENDING_COUNTS,
    });
  }

  public streamDemandesCreationOp(): Observable<DemandeCreationOp[]> {
    return this._fetchPage(1).pipe(
      expand((response, index) => {
        const nextPage = index + 2;
        return nextPage <= response.totalPages ? this._fetchPage(nextPage) : EMPTY;
      }),
      scan<DemandesCreationOpResponse, DemandeCreationOp[]>(
        (demandes, response) => [...demandes, ...response.items],
        [],
      ),
    );
  }

  public async getDemandesCreationOpCounts(): Promise<DemandesCreationOpCounts> {
    const response = await firstValueFrom(
      this._httpClient.get<DemandesCreationOpResponse>(
        this._getApiUrl('demandes-creation-op'),
        { params: Tools.buildHttpParams({ page: 1, pageSize: 1 }) },
      ),
    );
    return response.counts ?? emptyDemandesCreationOpCounts;
  }

  public async getDemandeCreationOpState(): Promise<DemandeCreationOpState | null> {
    try {
      return await firstValueFrom(
        this._httpClient.get<DemandeCreationOpState>(
          this._getApiUrl('demandes-creation-op/state'),
        ),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  public createDemandeCreationOp(
    payload: CreateDemandeCreationOpPayload,
  ): Promise<DemandeCreationOp> {
    return firstValueFrom(
      this._httpClient.post<DemandeCreationOp>(
        this._getApiUrl('demandes-creation-op'),
        payload,
      ),
    );
  }

  public acceptDemandeCreationOp(demandeId: string, typeOp: TypeOP): HttpMutationRequest {
    return {
      url: this._getApiUrl(`demandes-creation-op/${demandeId}/accept`),
      method: 'POST',
      body: { typeOp },
    };
  }

  public refuseDemandeCreationOp(
    demandeId: string,
    refusalReason = 'refusal',
  ): HttpMutationRequest {
    return {
      url: this._getApiUrl(`demandes-creation-op/${demandeId}/refuse`),
      method: 'POST',
      body: { refusalReason },
    };
  }

  private _fetchPage(page: number): Observable<DemandesCreationOpResponse> {
    return this._httpClient.get<DemandesCreationOpResponse>(
      this._getApiUrl('demandes-creation-op'),
      {
        params: Tools.buildHttpParams({
          page,
          pageSize: DEMANDES_CREATION_OP_PAGE_SIZE,
        }),
      },
    );
  }
}
