import { inject, Injectable, resource } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { KpisResponse } from '@domains/kpis/kpis.model';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { OpStore } from '../op/op.store';

@Injectable({
  providedIn: 'root',
})
export class KpisApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _opStore = inject(OpStore);
  private readonly _opId = this._opStore.selectedOpId;
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public readonly kpisResource = resource({
    params: () => {
      const opId = this._opId();
      if (!opId) return undefined;
      return { opId };
    },
    loader: ({ params }) => this.getKpis(params.opId),
  });

  private getKpis(opId: string): Promise<KpisResponse> {
    return firstValueFrom(
      this._httpClient.get<KpisResponse>(this._getApiUrl('kpis'), { params: { opId } }),
    );
  }
}
