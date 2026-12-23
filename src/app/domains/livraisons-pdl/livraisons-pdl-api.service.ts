import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ApiBaseService } from '@core/services/api-base.service';
import { ReloadResource } from '@core/decorators/reload-resource.decorator';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { PdlKpiResponse } from '@shared/types/pdl-kpi.types';
import { catchError, tap, EMPTY, Observable } from 'rxjs';
import {
  LivraisonCreate,
  LivraisonResponse,
  LivraisonsAnnualResponse,
  LivraisonsPaginatedResponse,
} from './livraisons-pdl-types';

const baseApiUrl = ApiBaseService.buildApiUrl('livraisons-pdl');
const kpiApiUrl = ApiBaseService.buildApiUrl('kpis/livraisons-pdl');

@Injectable()
export class PdlLivraisonsApiService {
  private readonly _http = inject(HttpClient);
  private readonly _notificationService = inject(NotificationService);
  private readonly _pdlsStore = inject(PdlsStore);

  public pdlLivraisonsResources = httpResource<LivraisonsPaginatedResponse>(() => {
    const pdlId = this._pdlsStore.selectedPdlId();
    if (!pdlId || !this._pdlsStore.isLivraisonHistory()) {
      return;
    }
    return {
      url: baseApiUrl,
      params: { pdlId },
    };
  });

  public pdlLivraisonsKpiResource = httpResource<PdlKpiResponse>(() => {
    const pdlId = this._pdlsStore.selectedPdlId();
    if (!pdlId || !this._pdlsStore.isLivraisonHistory()) {
      return;
    }
    return {
      url: kpiApiUrl,
      params: { pdlId },
    };
  });

  public pdlAnnualLivraisonsResource = httpResource<LivraisonsAnnualResponse>(() => {
    const pdlId = this._pdlsStore.selectedPdlId();
    if (!pdlId || !this._pdlsStore.isLivraisonHistory()) {
      return;
    }
    return {
      url: `${baseApiUrl}/annuelles`,
      params: { pdlId },
    };
  });

  @ReloadResource(
    'pdlLivraisonsResources',
    'pdlLivraisonsKpiResource',
    'pdlAnnualLivraisonsResource',
  )
  public createLivraison(data: LivraisonCreate): Observable<LivraisonResponse> {
    return this._http.post<LivraisonResponse>(baseApiUrl, { ...data }).pipe(
      tap(() => {
        this._notificationService.success({
          description: 'Livraison créée avec succès',
        });
      }),
      catchError(() => {
        this._notificationService.error({
          description: 'La création de la livraison a échoué',
        });
        return EMPTY;
      }),
    );
  }

  @ReloadResource(
    'pdlLivraisonsResources',
    'pdlLivraisonsKpiResource',
    'pdlAnnualLivraisonsResource',
  )
  public editLivraison(
    livraisonId: string,
    data: LivraisonCreate,
  ): Observable<LivraisonResponse> {
    return this._http
      .put<LivraisonResponse>(`${baseApiUrl}/${livraisonId}`, { ...data })
      .pipe(
        tap(() => {
          this._notificationService.success({
            description: 'Livraison modifiée avec succès',
          });
        }),
        catchError(() => {
          this._notificationService.error({
            description: 'La modification de la livraison a échoué',
          });
          return EMPTY;
        }),
      );
  }

  @ReloadResource(
    'pdlLivraisonsResources',
    'pdlLivraisonsKpiResource',
    'pdlAnnualLivraisonsResource',
  )
  public deleteLivraison(livraisonId: string): Observable<void> {
    return this._http.delete<void>(`${baseApiUrl}/${livraisonId}`);
  }
}
