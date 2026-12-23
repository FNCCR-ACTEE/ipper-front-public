import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient, HttpContext, httpResource } from '@angular/common/http';
import { inject, Injectable, resource, signal } from '@angular/core';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { AuditListResponse } from '@domains/admin/admin.models';
import { SiteHistoryActivity } from '@domains/sites/site-history.models';
import {
  CreationSiteValues,
  Site,
  SiteDetailedResponse,
  SiteResponse,
  UpdateSiteValues,
} from '@domains/sites/sites.models';
import { parseContentDispositionFilename } from '@shared/tools/http.utils';
import omit from 'lodash/omit';
import { firstValueFrom, map, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SitesApiService {
  private _httpClient = inject(HttpClient);
  private _opStore = inject(OpStore);
  private _selectedOpId = this._opStore.selectedOpId;
  private _selectedSiteId = signal<string | undefined>(undefined);
  private _getApiUrl = ApiBaseService.buildApiUrl;
  public sitesListResource = resource({
    params: () => this._selectedOpId() ?? undefined,
    loader: () => this.getSites(),
    defaultValue: [],
  });

  public siteHistoryResource = httpResource<SiteHistoryActivity[]>(
    () => {
      const siteId = this._selectedSiteId();
      if (!siteId) {
        return undefined;
      }
      return {
        url: this._getApiUrl('audits/activities/by-site'),
        params: { site_id: siteId },
      };
    },
    {
      defaultValue: [] as SiteHistoryActivity[],
      parse: (response: unknown): SiteHistoryActivity[] => {
        if (Array.isArray(response)) {
          return response;
        }
        return (response as AuditListResponse<SiteHistoryActivity>).items ?? [];
      },
    },
  );

  private get _opId(): string {
    const opId = this._selectedOpId();
    if (opId !== null) {
      return opId;
    }
    throw new Error(`No OP selected!`);
  }

  public setSelectedSiteId(siteId: string | undefined): void {
    this._selectedSiteId.set(siteId);
  }

  public async getSites(): Promise<Site[]> {
    return firstValueFrom(
      this._httpClient
        .get<SiteResponse>(this._getApiUrl('sites'), {
          params: { opId: this._opId },
        })
        .pipe(map((response) => response.items)),
    );
  }

  public getSite$(siteId: string): Observable<Site> {
    return this._httpClient
      .get<SiteDetailedResponse>(this._getApiUrl(`sites/${siteId}`))
      .pipe(map((response) => omit(response, 'batiments')));
  }

  public createSite(payload: CreationSiteValues): HttpMutationRequest {
    return {
      url: this._getApiUrl('sites'),
      method: 'POST',
      body: payload,
    };
  }

  public updateSite(payload: UpdateSiteValues): HttpMutationRequest {
    return {
      url: this._getApiUrl(`sites/${payload.id}`),
      method: 'PATCH',
      body: {
        ...payload,
        id: undefined,
        estVerifie: undefined,
      },
    };
  }

  public deleteSite(payload: string[], siteId: string | undefined): HttpMutationRequest {
    return {
      url: this._getApiUrl(`sites/${siteId}`),
      method: 'DELETE',
      params: { deletePdlIds: payload },
    };
  }

  public batchDeleteSites(siteIds: string[]): HttpMutationRequest {
    return {
      url: this._getApiUrl('sites/batch-delete'),
      method: 'POST',
      body: { siteIds },
    };
  }

  public verifierSite(siteId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`sites/${siteId}/verifier`),
      method: 'POST',
      context: new HttpContext().set(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION, true),
    };
  }

  public async downloadSiteExport(): Promise<void> {
    const response = await firstValueFrom(
      this._httpClient.get(this._getApiUrl('sites/export'), {
        params: { opId: this._opId },
        responseType: 'blob',
        observe: 'response',
      }),
    );
    const blob = response.body!;
    const fileName =
      parseContentDispositionFilename(response.headers.get('Content-Disposition')) ??
      this._buildExportFallbackName();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  private _buildExportFallbackName(): string {
    const opNom = this._opStore.selectedOpData()?.nom ?? '';
    const now = new Date();
    const jj = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const aaaa = now.getFullYear();
    const opSlug = opNom
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // retire les accents
      .replace(/[^a-zA-Z0-9]+/g, '_') // espaces/caractères spéciaux -> _
      .replace(/^_+|_+$/g, ''); // _ en début/fin
    return `export_sites_${opSlug}_${jj}-${mm}-${aaaa}.xlsx`;
  }
}
