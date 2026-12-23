import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import {
  ConsommationAnnuelleValue,
  ConsommationVehiculesResponse,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ConsommationVehiculesApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _opStore = inject(OpStore);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;
  private readonly _selectedOpId = this._opStore.selectedOpId;
  public readonly consommationVehiculeListResource = resource({
    params: () => this._selectedOpId() ?? undefined,
    loader: async ({ params }) => {
      const response = await this.getConsommationVehicules(params);
      return response.items;
    },
    defaultValue: [],
  });

  private getConsommationVehicules(opId: string): Promise<ConsommationVehiculesResponse> {
    return firstValueFrom(
      this._httpClient.get<ConsommationVehiculesResponse>(
        this._getApiUrl('consommations-vehicules'),
        { params: { opId } },
      ),
    );
  }

  public addConsommation(payload: ConsommationAnnuelleValue): HttpMutationRequest {
    return {
      url: this._getApiUrl('consommations-vehicules'),
      method: 'POST',
      body: payload,
    };
  }

  public editConsommation(payload: ConsommationAnnuelleValue): HttpMutationRequest {
    return {
      url: this._getApiUrl(`consommations-vehicules/${payload.id}`),
      method: 'PATCH',
      body: payload,
    };
  }
}
