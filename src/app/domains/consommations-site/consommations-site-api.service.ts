import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { SiteStore } from '@domains/sites/sites.store';
import { firstValueFrom } from 'rxjs';
import {
  ConsommationsEauSiteResponse,
  ConsommationsSiteResponse,
} from './consommations-site.model';

@Injectable()
export class ConsommationsSiteApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _siteStore = inject(SiteStore);

  public readonly siteConsommationsResource = httpResource<ConsommationsSiteResponse>(
    () => {
      const siteId = this._siteStore.selectedSiteId();
      if (!siteId) {
        return undefined;
      }
      return {
        url: ApiBaseService.buildApiUrl(`sites/${siteId}/consommations`),
      };
    },
  );

  public getSiteWaterConsommations(
    siteId: string,
  ): Promise<ConsommationsEauSiteResponse> {
    return firstValueFrom(
      this._httpClient.get<ConsommationsEauSiteResponse>(
        ApiBaseService.buildApiUrl(`sites/${siteId}/consommations-eau`),
      ),
    );
  }
}
