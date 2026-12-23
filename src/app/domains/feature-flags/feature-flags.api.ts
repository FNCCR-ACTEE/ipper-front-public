import { httpResource } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { FeatureFlagsConfiguration } from './feature-flags.models';

@Injectable({ providedIn: 'root' })
export class FeatureFlagsApiService {
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public readonly enabledFlagNamesResource = httpResource<string[]>(
    () => this._getApiUrl('config'),
    {
      parse: (response) => (response as FeatureFlagsConfiguration).featureFlags ?? [],
      defaultValue: [],
    },
  );
}
