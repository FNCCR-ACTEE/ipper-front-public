import { computed, inject, Injectable, resource } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import {
  BandeauConsentement,
  ConsentementCollecteCreate,
  GetConsentementsResponse,
  Distributor,
} from './consentements.models';

@Injectable({
  providedIn: 'root',
})
export class ConsentementsApi {
  private _opStore = inject(OpStore);
  private _authStore = inject(AuthenticationStore);
  private _selectedOpId = this._opStore.selectedOpId;
  private _httpClient = inject(HttpClient);
  private _getApiUrl = ApiBaseService.buildApiUrl;

  private _hasAdminRoleForSelectedOp = computed(() => {
    const opId = this._selectedOpId();
    const user = this._authStore.user();
    if (!user || !opId) return undefined;
    return this._authStore.hasPermissions(
      PERMISSION_MODULE.GESTION_MANDATS,
      PERMISSION_ACTION.READ,
      opId,
    )
      ? opId
      : undefined;
  });

  public consentementResource = resource({
    params: () => {
      return this._hasAdminRoleForSelectedOp();
    },
    loader: async ({ params }) => {
      const response = await this.getConsentements(params);
      return response.items;
    },
    defaultValue: [],
  });

  public bandeauResource = resource({
    params: () => this._selectedOpId() ?? undefined,
    loader: ({ params: opId }) => this.getBandeau(opId),
  });

  public collecte(payload: {
    distributor: Distributor;
    consentement: ConsentementCollecteCreate;
  }): HttpMutationRequest {
    return {
      url: this._getApiUrl(`consentements/collecte`),
      method: 'POST',
      body: payload.consentement,
      params: { provider: payload.distributor },
    };
  }

  public getBandeau(opId: string): Promise<BandeauConsentement> {
    return firstValueFrom(
      this._httpClient.get<BandeauConsentement>(
        this._getApiUrl('consentements/bandeau'),
        { params: { opId } },
      ),
    );
  }

  public getConsentements(opId: string): Promise<GetConsentementsResponse> {
    return firstValueFrom(
      this._httpClient.get<GetConsentementsResponse>(
        this._getApiUrl(`consentements/collecte`),
        { params: { opId } },
      ),
    );
  }
}
