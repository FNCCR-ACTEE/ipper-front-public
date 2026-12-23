import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpResourceRef, httpResource } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { McpAuthorization } from './mcp-authorizations.models';

@Injectable({ providedIn: 'root' })
export class McpAuthorizationsApiService {
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public createAuthorizationsResource(
    allUsers: () => boolean,
  ): HttpResourceRef<McpAuthorization[]> {
    return httpResource<McpAuthorization[]>(
      () => ({
        url: this._getApiUrl('mcp-oauth/authorizations'),
        params: { allUsers: allUsers() },
      }),
      { defaultValue: [] },
    );
  }

  public revokeAuthorization(authorizationId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`mcp-oauth/authorizations/${authorizationId}/revoke`),
      method: 'POST',
      body: {},
    };
  }
}
