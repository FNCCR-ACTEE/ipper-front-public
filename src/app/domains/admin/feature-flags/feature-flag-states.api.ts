import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { httpResource } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { FeatureFlagName } from '@domains/feature-flags/feature-flags.models';
import { FeatureFlagListResponse, FeatureFlagState } from './feature-flag-states.models';

@Injectable({ providedIn: 'root' })
export class AdminFeatureFlagStatesApiService {
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public readonly statesResource = httpResource<FeatureFlagState[]>(
    () => this._getApiUrl('admin/feature-flags'),
    {
      parse: (response) => (response as FeatureFlagListResponse).items,
      defaultValue: [],
    },
  );

  public replaceFlag(name: FeatureFlagName, isEnabled: boolean): HttpMutationRequest {
    return {
      url: this._getApiUrl(`admin/feature-flags/${name}`),
      method: 'PUT',
      body: { isEnabled },
    };
  }

  public deleteFlag(name: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`admin/feature-flags/${name}`),
      method: 'DELETE',
    };
  }
}
