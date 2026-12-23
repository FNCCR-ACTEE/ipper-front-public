import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { ReloadResource } from '@core/decorators/reload-resource.decorator';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { PdlKpiResponse } from '@shared/types/pdl-kpi.types';
import { Observable } from 'rxjs';
import {
  ConsommationCorrection,
  ConsommationCreate,
  ConsommationResolution,
  ConsommationResponse,
  ConsommationsAnnualResponse,
  ConsommationsPaginatedResponse,
} from './consommations-pdl-types';

const baseApiUrl = ApiBaseService.buildApiUrl('consommations-pdl');
const kpiApiUrl = ApiBaseService.buildApiUrl('kpis/consommations-pdl');

@Injectable()
export class PdlConsommationApiService {
  private readonly _http = inject(HttpClient);
  private readonly _pdlsStore = inject(PdlsStore);

  public pdlConsommationResources = httpResource<ConsommationsPaginatedResponse>(() => {
    const pdlId = this._pdlsStore.selectedPdlId();
    if (
      !pdlId ||
      this._pdlsStore.isLivraisonHistory() ||
      this._pdlsStore.isSelectedPdlWaterMeter()
    ) {
      return;
    }
    return {
      url: baseApiUrl,
      params: { pdlId },
    };
  });

  public pdlAnnualConsommationsResource = httpResource<ConsommationsAnnualResponse>(
    () => {
      const pdlId = this._pdlsStore.selectedPdlId();
      if (
        !pdlId ||
        this._pdlsStore.isLivraisonHistory() ||
        this._pdlsStore.isSelectedPdlWaterMeter()
      ) {
        return;
      }
      return {
        url: `${baseApiUrl}/annuelles`,
        params: { pdlId },
      };
    },
  );

  public pdlConsommationKpiResource = httpResource<PdlKpiResponse>(() => {
    const pdlId = this._pdlsStore.selectedPdlId();
    if (
      !pdlId ||
      this._pdlsStore.isLivraisonHistory() ||
      this._pdlsStore.isSelectedPdlWaterMeter()
    ) {
      return;
    }
    return {
      url: kpiApiUrl,
      params: { pdlId },
    };
  });

  @ReloadResource(
    'pdlConsommationResources',
    'pdlConsommationKpiResource',
    'pdlAnnualConsommationsResource',
  )
  public createConsommation(data: ConsommationCreate): Observable<ConsommationResponse> {
    return this._http.post<ConsommationResponse>(baseApiUrl, data);
  }

  @ReloadResource(
    'pdlConsommationResources',
    'pdlConsommationKpiResource',
    'pdlAnnualConsommationsResource',
  )
  public editConsommation(
    consommationId: string,
    data: ConsommationCreate,
  ): Observable<ConsommationResponse> {
    return this._http.put<ConsommationResponse>(`${baseApiUrl}/${consommationId}`, data);
  }

  @ReloadResource(
    'pdlConsommationResources',
    'pdlConsommationKpiResource',
    'pdlAnnualConsommationsResource',
  )
  public correctConsommation(
    consommationId: string,
    data: ConsommationCorrection,
  ): Observable<ConsommationResponse> {
    return this._http.patch<ConsommationResponse>(
      `${baseApiUrl}/${consommationId}`,
      data,
    );
  }

  @ReloadResource(
    'pdlConsommationResources',
    'pdlConsommationKpiResource',
    'pdlAnnualConsommationsResource',
  )
  public resolveConsommation(
    consommationId: string,
    data: ConsommationResolution,
  ): Observable<ConsommationResponse> {
    return this._http.post<ConsommationResponse>(
      `${baseApiUrl}/${consommationId}/arbitrage`,
      data,
    );
  }

  @ReloadResource(
    'pdlConsommationResources',
    'pdlConsommationKpiResource',
    'pdlAnnualConsommationsResource',
  )
  public deleteConsommation(consommationId: string): Observable<void> {
    return this._http.delete<void>(`${baseApiUrl}/${consommationId}`);
  }
}
