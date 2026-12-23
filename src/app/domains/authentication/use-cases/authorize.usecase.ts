import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { LoginResponse, User } from '../authentication.models';
import { isOrganismeExcluErrorBody, OrganismeExcluError } from '../authentication.utils';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';

const NONCE_KEY = 'nonce';
const STATE_KEY = 'state';

@Injectable({ providedIn: 'root' })
export class AuthorizeUseCase {
  private readonly _router = inject(Router);
  private readonly _api = inject(AuthenticationApiService);
  private readonly _tokenService = inject(TokenService);
  private readonly _authStore = inject(AuthenticationStore);

  async execute(): Promise<User> {
    const { code, state } = this._router.parseUrl(this._router.url).queryParams;

    const nonce = this.validateState(state);
    if (!nonce) {
      this._authStore.setLoginError({
        status: 401,
        message: 'Le code "state" ne correspond pas',
      });
      throw new Error('Invalid state');
    }

    const response = await this.login(code, nonce);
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

  private async login(code: string, nonce: string): Promise<LoginResponse> {
    try {
      return await this._api.login({ code, nonce });
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && isOrganismeExcluErrorBody(error.error)) {
        const organisme = { ...error.error.details, message: error.error.message };
        this._authStore.setOrganismeExclu(organisme);
        throw new OrganismeExcluError(organisme);
      }
      throw error;
    }
  }

  private validateState(state: string): string | null {
    const storedState = localStorage.getItem(STATE_KEY);
    if (state === storedState) {
      localStorage.removeItem(STATE_KEY);
      return localStorage.getItem(NONCE_KEY);
    }
    return null;
  }
}
