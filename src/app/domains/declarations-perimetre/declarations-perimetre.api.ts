import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { firstValueFrom } from 'rxjs';
import {
  ControleFichierPayload,
  StatutCollectivitesAdherentes,
} from './declarations-perimetre.models';

@Injectable({ providedIn: 'root' })
export class DeclarationsPerimetreApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _opStore = inject(OpStore);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public readonly statutResource = resource({
    params: () => this._opStore.selectedOpId() ?? undefined,
    loader: ({ params: opId }) => this.getStatut(opId),
  });

  public getStatut(opId: string): Promise<StatutCollectivitesAdherentes> {
    return firstValueFrom(
      this._httpClient.get<StatutCollectivitesAdherentes>(
        this._getApiUrl(`declarations-op-enfants/${opId}/status`),
      ),
    );
  }

  public controleFichier({ opId, file }: ControleFichierPayload): HttpMutationRequest {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return {
      url: this._getApiUrl(`declarations-op-enfants/${opId}/controle-fichier`),
      method: 'POST',
      body: formData,
      context: new HttpContext().set(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION, true),
    };
  }

  public notifyAdmins(opId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`declarations-op-enfants/${opId}/notify-admins`),
      method: 'POST',
      body: {},
    };
  }
}
