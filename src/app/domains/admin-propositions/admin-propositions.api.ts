import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable, resource, signal } from '@angular/core';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { firstValueFrom } from 'rxjs';
import {
  AdminProposition,
  AdminPropositionsResponse,
  ProposeAdminPayload,
} from './admin-propositions.models';

@Injectable({ providedIn: 'root' })
export class AdminPropositionsApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _opStore = inject(OpStore);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;
  private readonly _isTracked = signal(false);

  public readonly propositionsResource = resource({
    params: () =>
      this._isTracked() ? (this._opStore.selectedOpId() ?? undefined) : undefined,
    loader: ({ params: opId }) => this.getPropositions(opId),
    defaultValue: [],
  });

  public track(): void {
    this._isTracked.set(true);
  }

  public async getPropositions(opId: string): Promise<AdminProposition[]> {
    const response = await firstValueFrom(
      this._httpClient.get<AdminPropositionsResponse>(
        this._getApiUrl('users/admin-propositions'),
        {
          params: { opId },
          context: new HttpContext().set(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION, true),
        },
      ),
    );
    return response.items;
  }

  public proposeAdmin({ opId, emails }: ProposeAdminPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl('users/propose-admin'),
      method: 'POST',
      body: { opId, emails },
      context: new HttpContext().set(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION, true),
    };
  }
}
