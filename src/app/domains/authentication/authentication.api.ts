import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { ApiBaseService } from '@core/services/api-base.service';
import { SKIP_AUTH_ERROR_HANDLING } from '@core/interceptors/auth-context.tokens';
import {
  FirstConnectionRequest,
  LoginResponse,
  RefreshResponse,
  RoleChoice,
  User,
  UserOrganismes,
  UserPermissionsResponse,
  UserPreferences,
} from './authentication.models';

@Injectable({
  providedIn: 'root',
})
export class AuthenticationApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly baseUrl = ApiBaseService.buildApiUrl('auth');

  login(loginData: { code: string; nonce: string }): Promise<LoginResponse> {
    return firstValueFrom(
      this._httpClient.post<LoginResponse>(`${this.baseUrl}/login`, loginData),
    );
  }

  getCurrentUser(): Promise<User> {
    return firstValueFrom(
      this._httpClient.get<User>(`${this.baseUrl}/me`, {
        context: new HttpContext().set(SKIP_AUTH_ERROR_HANDLING, true),
      }),
    );
  }

  requestMagicLink(email: string): Promise<void> {
    return firstValueFrom(
      this._httpClient.post<void>(`${this.baseUrl}/magic-link`, { email }),
    );
  }

  consumeMagicLink(token: string): Promise<LoginResponse> {
    return firstValueFrom(
      this._httpClient.post<LoginResponse>(`${this.baseUrl}/magic-link/consume`, {
        token,
      }),
    );
  }

  updatePreferences(preferences: UserPreferences): HttpMutationRequest {
    return {
      url: `${this.baseUrl}/me/preferences`,
      method: 'PATCH',
      body: { preferences },
    };
  }

  logout(): Promise<{ logout_url: string }> {
    return firstValueFrom(
      this._httpClient.post<{ logout_url: string }>(`${this.baseUrl}/logout`, {}),
    );
  }

  refresh(refreshToken: string): Observable<RefreshResponse> {
    return this._httpClient.post<RefreshResponse>(`${this.baseUrl}/refresh`, {
      refreshToken,
    });
  }

  getMyPermissions(): Promise<UserPermissionsResponse> {
    return firstValueFrom(
      this._httpClient.get<UserPermissionsResponse>(
        ApiBaseService.buildApiUrl('user-permissions/mine'),
      ),
    );
  }

  inviteBatch(emails: string[]): HttpMutationRequest {
    return {
      url: ApiBaseService.buildApiUrl('users/invite/batch'),
      method: 'POST',
      body: { emails },
    };
  }

  completeFirstConnection(
    userId: string,
    roleChoice: RoleChoice,
    cguAccepted: boolean,
  ): Promise<UserOrganismes> {
    const body: FirstConnectionRequest = { roleChoice, cguAccepted };
    return firstValueFrom(
      this._httpClient.post<UserOrganismes>(
        ApiBaseService.buildApiUrl('user-roles/first-connection'),
        body,
        {
          params: {
            userId,
          },
        },
      ),
    );
  }
}
