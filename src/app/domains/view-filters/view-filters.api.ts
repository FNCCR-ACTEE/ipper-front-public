import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { firstValueFrom } from 'rxjs';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { OpStore } from '../op/op.store';
import { ViewFilters } from './view-filters.model';

@Injectable({
  providedIn: 'root',
})
export class ViewFiltersApiService {
  private readonly _opStore = inject(OpStore);
  private readonly opId = this._opStore.selectedOpId;
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;
  public readonly viewFiltersResource = resource({
    params: () => {
      const opId = this.opId();
      if (!opId) return undefined;
      return { opId };
    },
    loader: ({ params }) => this.getViewFilters(params.opId),
    defaultValue: [],
  });

  /** Le back renvoie la liste déjà triée (positions d'abord, puis par nom). */
  getViewFilters(opId: string): Promise<ViewFilters[]> {
    return firstValueFrom(
      this._httpClient.get<ViewFilters[]>(this._getApiUrl('user-view-filters'), {
        params: { opId },
      }),
    );
  }

  createViewFilters(data: ViewFilters): HttpMutationRequest {
    return {
      url: this._getApiUrl('user-view-filters'),
      method: 'POST',
      body: { ...data, id: undefined, isHidden: undefined, position: undefined },
    };
  }

  updateViewFilters(data: ViewFilters): HttpMutationRequest {
    return {
      url: this._getApiUrl(`user-view-filters/${data.id}`),
      method: 'PATCH',
      body: data,
    };
  }

  updateViewFiltersList(views: ViewFilters[]): Promise<ViewFilters[]> {
    return Promise.all(
      views.map((view) =>
        firstValueFrom(
          this._httpClient.patch<ViewFilters>(
            this._getApiUrl(`user-view-filters/${view.id}`),
            view,
          ),
        ),
      ),
    );
  }

  deleteViewFilters(id: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`user-view-filters/${id}`),
      method: 'DELETE',
    };
  }
}
