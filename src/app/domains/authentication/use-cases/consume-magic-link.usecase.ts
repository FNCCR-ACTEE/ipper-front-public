import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../authentication.models';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';

@Injectable({ providedIn: 'root' })
export class ConsumeMagicLinkUseCase {
  private readonly _router = inject(Router);
  private readonly _api = inject(AuthenticationApiService);
  private readonly _tokenService = inject(TokenService);
  private readonly _authStore = inject(AuthenticationStore);

  async execute(): Promise<User> {
    const { token } = this._router.parseUrl(this._router.url).queryParams;
    if (!token) {
      throw new Error('Missing magic link token');
    }

    const response = await this._api.consumeMagicLink(token);
    const expiresAt = this._tokenService.storeToken(
      response.accessToken,
      response.expiresIn,
    );
    this._tokenService.storeRefreshToken(response.refreshToken);
    this._tokenService.scheduleRefresh(expiresAt);
    this._authStore.setLoginState(response.user, expiresAt);

    try {
      await this._authStore.loadPermissions();
    } catch (error: unknown) {
      console.error('Failed to load user permissions after login', error);
    }

    return response.user;
  }
}
