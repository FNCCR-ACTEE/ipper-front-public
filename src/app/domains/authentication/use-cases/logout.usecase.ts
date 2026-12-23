import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';

const NONCE_KEY = 'nonce';
const STATE_KEY = 'state';
// 'authorized' is Swagger UI's persistAuthorization storage key.
const SWAGGER_AUTHORIZED_KEY = 'authorized';

@Injectable({ providedIn: 'root' })
export class LogoutUseCase {
  private readonly _authApi = inject(AuthenticationApiService);
  private readonly _tokenService = inject(TokenService);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _router = inject(Router);

  async execute(): Promise<void> {
    this._tokenService.cancelRefreshTimer();
    const response = await this._authApi.logout();
    this._tokenService.clearToken();
    localStorage.removeItem(NONCE_KEY);
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(SWAGGER_AUTHORIZED_KEY);
    this._authStore.reset();
    const logoutUrl = response?.logout_url || null;
    if (logoutUrl) {
      window.location.href = logoutUrl;
    } else {
      this._router.navigate(['login']);
    }
  }
}
