import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import {
  ConsommationAnnuelleValue,
  ConsommationEclairagePublicResponse,
} from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ConsommationEclairagePublicApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _opStore = inject(OpStore);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;
  private readonly _selectedOpId = this._opStore.selectedOpId;

  public readonly consommationEclairagePublicListResource = resource({
    params: () => this._selectedOpId() ?? undefined,
    loader: async ({ params }) => {
      if (params === undefined) return [];
      const response = await this.getConsommationEclairagePublic(params);
      return response.items;
    },
    defaultValue: [],
  });

  private getConsommationEclairagePublic(
    opId: string,
  ): Promise<ConsommationEclairagePublicResponse> {
    return firstValueFrom(
      this._httpClient.get<ConsommationEclairagePublicResponse>(
        this._getApiUrl('consommations-eclairage-public'),
        { params: { opId } },
      ),
    );
  }

  public addConsommation(payload: ConsommationAnnuelleValue): HttpMutationRequest {
    return {
      url: this._getApiUrl('consommations-eclairage-public'),
      method: 'POST',
      body: payload,
    };
  }

  public editConsommation(payload: ConsommationAnnuelleValue): HttpMutationRequest {
    return {
      url: this._getApiUrl(`consommations-eclairage-public/${payload.id}`),
      method: 'PATCH',
      body: payload,
    };
  }
}
