import { Injectable, inject, DestroyRef } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription, timer, firstValueFrom } from 'rxjs';
import { clearConsentBannerDismissals } from '@core/session/consent-banner-dismissal';
import { AuthenticationApiService } from './authentication.api';
import {
  TOKEN_KEY,
  TOKEN_EXPIRES_AT_KEY,
  REFRESH_TOKEN_KEY,
} from './authentication.models';

@Injectable({ providedIn: 'root' })
export class TokenService {
  private readonly _authApiService = inject(AuthenticationApiService);
  private readonly _router = inject(Router);
  private readonly _destroyRef = inject(DestroyRef);
  private _refreshTimerSubscription: Subscription | null = null;
  private _refreshInProgress: Promise<string | null> | null = null;
  private readonly _onVisibilityChange = this.onVisibilityChange.bind(this);

  private readonly REFRESH_MARGIN_MS = 2 * 60 * 1000;

  constructor() {
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    this._destroyRef.onDestroy(() => {
      this.cancelRefreshTimer();
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    });
  }

  private onVisibilityChange(): void {
    if (document.visibilityState !== 'visible') return;
    if (!this.getRefreshToken()) return;

    if (this.isTokenExpired()) {
      this.refreshAccessToken();
    }
  }

  storeToken(accessToken: string, expiresIn: number): number {
    const expiresAt = Date.now() + expiresIn * 1000;
    window.localStorage.setItem(TOKEN_KEY, accessToken);
    window.localStorage.setItem(TOKEN_EXPIRES_AT_KEY, expiresAt.toString());
    return expiresAt;
  }

  getToken(): string | null {
    return window.localStorage.getItem(TOKEN_KEY);
  }

  getExpiresAt(): number | null {
    const expiresAtStr = window.localStorage.getItem(TOKEN_EXPIRES_AT_KEY);
    return expiresAtStr ? parseInt(expiresAtStr, 10) : null;
  }

  storeRefreshToken(refreshToken: string): void {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  getRefreshToken(): string | null {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  isTokenExpired(): boolean {
    const expiresAt = this.getExpiresAt();
    if (!expiresAt) return true;
    return Date.now() >= expiresAt - this.REFRESH_MARGIN_MS;
  }

  isTokenCompletelyExpired(): boolean {
    const expiresAt = this.getExpiresAt();
    if (!expiresAt) return true;
    return Date.now() >= expiresAt;
  }

  clearToken(): void {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(TOKEN_EXPIRES_AT_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem('token');
    clearConsentBannerDismissals();
    this.cancelRefreshTimer();
  }

  scheduleRefresh(expiresAt: number): void {
    this.cancelRefreshTimer();

    const refreshTime = expiresAt - this.REFRESH_MARGIN_MS - Date.now();

    if (refreshTime <= 0) {
      this.refreshAccessToken();
      return;
    }

    this._refreshTimerSubscription = timer(refreshTime).subscribe(() => {
      this.refreshAccessToken();
    });
  }

  /**
   * Single entry point for token refresh.
   * Deduplicates concurrent calls: if a refresh is already in flight,
   * returns the same promise instead of making a second API call.
   * Returns the new access token on success, or null on failure.
   */
  refreshAccessToken(): Promise<string | null> {
    if (this._refreshInProgress) {
      return this._refreshInProgress;
    }

    this._refreshInProgress = this.doRefresh().finally(() => {
      this._refreshInProgress = null;
    });

    return this._refreshInProgress;
  }

  private async doRefresh(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearToken();
      this._router.navigate(['login']);
      return null;
    }

    try {
      const response = await firstValueFrom(this._authApiService.refresh(refreshToken));
      const expiresAt = this.storeToken(response.accessToken, response.expiresIn);
      this.storeRefreshToken(response.refreshToken);
      this.scheduleRefresh(expiresAt);
      return response.accessToken;
    } catch {
      this.clearToken();
      this._router.navigate(['login']);
      return null;
    }
  }

  cancelRefreshTimer(): void {
    if (this._refreshTimerSubscription) {
      this._refreshTimerSubscription.unsubscribe();
      this._refreshTimerSubscription = null;
    }
  }
}
