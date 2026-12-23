import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { firstValueFrom } from 'rxjs';
import {
  ConsommationEauCorrection,
  ConsommationEauKpiResponse,
  ConsommationsEauResponse,
  ConsommationsEauSaisie,
  ConsommationsEauSuppression,
} from './consommations-eau.models';

const baseApiUrl = ApiBaseService.buildApiUrl('consommations-eau');
const kpiApiUrl = ApiBaseService.buildApiUrl('kpis/consommations-eau');

@Injectable({ providedIn: 'root' })
export class ConsommationsEauApiService {
  private readonly _http = inject(HttpClient);

  public getHistory(pdlId: string): Promise<ConsommationsEauResponse> {
    return firstValueFrom(
      this._http.get<ConsommationsEauResponse>(baseApiUrl, { params: { pdlId } }),
    );
  }

  public getKpi(pdlId: string): Promise<ConsommationEauKpiResponse> {
    return firstValueFrom(
      this._http.get<ConsommationEauKpiResponse>(kpiApiUrl, { params: { pdlId } }),
    );
  }

  public createYears(payload: ConsommationsEauSaisie): HttpMutationRequest {
    return { url: baseApiUrl, method: 'POST', body: payload };
  }

  public correctYear({ id, volume }: ConsommationEauCorrection): HttpMutationRequest {
    return { url: `${baseApiUrl}/${id}`, method: 'PATCH', body: { volume } };
  }

  public deleteYears({
    pdlId,
    annees,
  }: ConsommationsEauSuppression): HttpMutationRequest {
    return { url: baseApiUrl, method: 'DELETE', params: { pdlId, annees } };
  }
}
