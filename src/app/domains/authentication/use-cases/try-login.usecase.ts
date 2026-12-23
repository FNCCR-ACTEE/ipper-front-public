import { inject, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';

@Injectable({ providedIn: 'root' })
export class TryLoginUseCase {
  private readonly _api = inject(AuthenticationApiService);
  private readonly _tokenService = inject(TokenService);
  private readonly _authStore = inject(AuthenticationStore);

  async execute(): Promise<void> {
    const expiresAt = this._tokenService.getExpiresAt();

    if (expiresAt && this._tokenService.isTokenExpired()) {
      const newToken = await this._tokenService.refreshAccessToken();
      if (!newToken) return;
    } else if (expiresAt) {
      this._tokenService.scheduleRefresh(expiresAt);
    }

    try {
      const user = await this._api.getCurrentUser();
      const currentExpiresAt = this._tokenService.getExpiresAt();
      this._authStore.setLoginState(user, currentExpiresAt ?? undefined);

      await this._authStore.loadPermissions();
    } catch (error: unknown) {
      const httpError = error as HttpErrorResponse;
      this._authStore.setLoginError({
        status: httpError.status,
        message: httpError.error?.detail || httpError.message,
      });
    }
  }
}
