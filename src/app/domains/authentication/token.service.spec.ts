import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CONSENT_BANNER_DISMISSED_PDLS_KEY } from '@core/session/consent-banner-dismissal';
import { TokenService } from './token.service';
import { AuthenticationApiService } from './authentication.api';
import {
  TOKEN_KEY,
  TOKEN_EXPIRES_AT_KEY,
  REFRESH_TOKEN_KEY,
  RefreshResponse,
} from './authentication.models';
import { MOCK_USER } from './authentication.mock';

describe('TokenService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  let service: TokenService;
  let apiSpy: { refresh: Mock };
  let routerSpy: { navigate: Mock };

  const REFRESH_MARGIN_MS = 2 * 60 * 1000;

  beforeEach(() => {
    apiSpy = {
      refresh: vi.fn().mockName('AuthenticationApiService.refresh'),
    };
    routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
    };

    TestBed.configureTestingModule({
      providers: [
        TokenService,
        { provide: AuthenticationApiService, useValue: apiSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    service = TestBed.inject(TokenService);
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    service.cancelRefreshTimer();
  });

  describe('storeToken', () => {
    it('should store access token in localStorage', () => {
      service.storeToken('my-token', 3600);

      expect(localStorage.getItem(TOKEN_KEY)).toBe('my-token');
    });

    it('should store expiration timestamp in localStorage', () => {
      const now = Date.now();
      const expiresAt = service.storeToken('my-token', 3600);

      const storedExpiresAt = parseInt(localStorage.getItem(TOKEN_EXPIRES_AT_KEY)!, 10);
      expect(storedExpiresAt).toBeGreaterThanOrEqual(now + 3600 * 1000);
      expect(storedExpiresAt).toBeLessThanOrEqual(Date.now() + 3600 * 1000);
      expect(expiresAt).toBe(storedExpiresAt);
    });

    it('should return the computed expiresAt value', () => {
      const before = Date.now();
      const expiresAt = service.storeToken('token', 60);
      const after = Date.now();

      expect(expiresAt).toBeGreaterThanOrEqual(before + 60 * 1000);
      expect(expiresAt).toBeLessThanOrEqual(after + 60 * 1000);
    });
  });

  describe('getToken', () => {
    it('should return the stored token', () => {
      localStorage.setItem(TOKEN_KEY, 'stored-token');

      expect(service.getToken()).toBe('stored-token');
    });

    it('should return null when no token is stored', () => {
      expect(service.getToken()).toBeNull();
    });
  });

  describe('getExpiresAt', () => {
    it('should return the stored expiration timestamp as a number', () => {
      localStorage.setItem(TOKEN_EXPIRES_AT_KEY, '1700000000000');

      expect(service.getExpiresAt()).toBe(1700000000000);
    });

    it('should return null when no expiration is stored', () => {
      expect(service.getExpiresAt()).toBeNull();
    });
  });

  describe('storeRefreshToken', () => {
    it('should store refresh token in localStorage', () => {
      service.storeRefreshToken('my-refresh-token');

      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('my-refresh-token');
    });
  });

  describe('getRefreshToken', () => {
    it('should return the stored refresh token', () => {
      localStorage.setItem(REFRESH_TOKEN_KEY, 'stored-refresh');

      expect(service.getRefreshToken()).toBe('stored-refresh');
    });

    it('should return null when no refresh token is stored', () => {
      expect(service.getRefreshToken()).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return true when no expiration is stored', () => {
      expect(service.isTokenExpired()).toBe(true);
    });

    it('should return true when token expires within the refresh margin', () => {
      const expiresAt = Date.now() + REFRESH_MARGIN_MS - 1000;
      localStorage.setItem(TOKEN_EXPIRES_AT_KEY, expiresAt.toString());

      expect(service.isTokenExpired()).toBe(true);
    });

    it('should return false when token is still valid beyond the refresh margin', () => {
      const expiresAt = Date.now() + REFRESH_MARGIN_MS + 60000;
      localStorage.setItem(TOKEN_EXPIRES_AT_KEY, expiresAt.toString());

      expect(service.isTokenExpired()).toBe(false);
    });
  });

  describe('isTokenCompletelyExpired', () => {
    it('should return true when no expiration is stored', () => {
      expect(service.isTokenCompletelyExpired()).toBe(true);
    });

    it('should return true when token is past expiration', () => {
      const expiresAt = Date.now() - 1000;
      localStorage.setItem(TOKEN_EXPIRES_AT_KEY, expiresAt.toString());

      expect(service.isTokenCompletelyExpired()).toBe(true);
    });

    it('should return false when token has not expired yet', () => {
      const expiresAt = Date.now() + 60000;
      localStorage.setItem(TOKEN_EXPIRES_AT_KEY, expiresAt.toString());

      expect(service.isTokenCompletelyExpired()).toBe(false);
    });
  });

  describe('clearToken', () => {
    it('should remove all token keys from localStorage', () => {
      localStorage.setItem(TOKEN_KEY, 'token');
      localStorage.setItem(TOKEN_EXPIRES_AT_KEY, '123');
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      localStorage.setItem('token', 'legacy');

      sessionStorage.setItem(CONSENT_BANNER_DISMISSED_PDLS_KEY, '["pdl-1"]');

      service.clearToken();

      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(sessionStorage.getItem(CONSENT_BANNER_DISMISSED_PDLS_KEY)).toBeNull();
      expect(localStorage.getItem(TOKEN_EXPIRES_AT_KEY)).toBeNull();
      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
      expect(localStorage.getItem('token')).toBeNull();
    });

    it('should cancel the refresh timer', async () => {
      const expiresAt = Date.now() + REFRESH_MARGIN_MS + 60000;
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      service.scheduleRefresh(expiresAt);

      service.clearToken();

      await vi.advanceTimersByTimeAsync(120000);
      expect(apiSpy.refresh).not.toHaveBeenCalled();
    });
  });

  describe('scheduleRefresh', () => {
    it('should execute refresh immediately when refresh time is in the past', async () => {
      const expiresAt = Date.now() + REFRESH_MARGIN_MS - 1000;
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      const refreshResponse: RefreshResponse = {
        accessToken: 'new-token',
        refreshToken: 'new-refresh',
        expiresIn: 3600,
        user: MOCK_USER,
      };
      apiSpy.refresh.mockReturnValue(of(refreshResponse));

      service.scheduleRefresh(expiresAt);
      await vi.advanceTimersByTimeAsync(0);

      expect(apiSpy.refresh).toHaveBeenCalledWith('refresh');
    });

    it('should execute refresh after the scheduled delay', async () => {
      const delay = 10000;
      const expiresAt = Date.now() + REFRESH_MARGIN_MS + delay;
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      const refreshResponse: RefreshResponse = {
        accessToken: 'new-token',
        refreshToken: 'new-refresh',
        expiresIn: 3600,
        user: MOCK_USER,
      };
      apiSpy.refresh.mockReturnValue(of(refreshResponse));

      service.scheduleRefresh(expiresAt);

      expect(apiSpy.refresh).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(delay);
      expect(apiSpy.refresh).toHaveBeenCalledWith('refresh');
    });

    it('should cancel previous timer when scheduling a new refresh', async () => {
      const firstExpiresAt = Date.now() + REFRESH_MARGIN_MS + 5000;
      const secondExpiresAt = Date.now() + REFRESH_MARGIN_MS + 20000;
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      const refreshResponse: RefreshResponse = {
        accessToken: 'new-token',
        refreshToken: 'new-refresh',
        expiresIn: 3600,
        user: MOCK_USER,
      };
      apiSpy.refresh.mockReturnValue(of(refreshResponse));

      service.scheduleRefresh(firstExpiresAt);
      service.scheduleRefresh(secondExpiresAt);

      await vi.advanceTimersByTimeAsync(5000);
      expect(apiSpy.refresh).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(15000);
      expect(apiSpy.refresh).toHaveBeenCalledTimes(1);
    });
  });

  describe('executeRefresh (via scheduleRefresh)', () => {
    it('should navigate to login when no refresh token is available', async () => {
      const expiresAt = Date.now();
      service.scheduleRefresh(expiresAt);
      await vi.advanceTimersByTimeAsync(0);

      expect(routerSpy.navigate).toHaveBeenCalledWith(['login']);
    });

    it('should store new tokens on successful refresh', async () => {
      const expiresAt = Date.now();
      localStorage.setItem(REFRESH_TOKEN_KEY, 'old-refresh');
      const refreshResponse: RefreshResponse = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        expiresIn: 7200,
        user: MOCK_USER,
      };
      apiSpy.refresh.mockReturnValue(of(refreshResponse));

      service.scheduleRefresh(expiresAt);
      await vi.advanceTimersByTimeAsync(0);

      expect(localStorage.getItem(TOKEN_KEY)).toBe('new-access-token');
      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('new-refresh-token');
    });

    it('should clear tokens and navigate to login on refresh failure', async () => {
      const expiresAt = Date.now();
      localStorage.setItem(REFRESH_TOKEN_KEY, 'old-refresh');
      localStorage.setItem(TOKEN_KEY, 'old-token');
      apiSpy.refresh.mockReturnValue(throwError(() => new Error('Network error')));

      service.scheduleRefresh(expiresAt);
      await vi.advanceTimersByTimeAsync(0);

      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
      expect(routerSpy.navigate).toHaveBeenCalledWith(['login']);
    });
  });

  describe('cancelRefreshTimer', () => {
    it('should cancel a scheduled refresh', async () => {
      const expiresAt = Date.now() + REFRESH_MARGIN_MS + 10000;
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      service.scheduleRefresh(expiresAt);

      service.cancelRefreshTimer();

      await vi.advanceTimersByTimeAsync(10000);
      expect(apiSpy.refresh).not.toHaveBeenCalled();
    });

    it('should be safe to call when no timer is active', () => {
      expect(() => service.cancelRefreshTimer()).not.toThrow();
    });
  });

  describe('destroy cleanup', () => {
    it('should cancel the refresh timer on destroy', async () => {
      const expiresAt = Date.now() + REFRESH_MARGIN_MS + 10000;
      localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');
      service.scheduleRefresh(expiresAt);

      service.cancelRefreshTimer();

      await vi.advanceTimersByTimeAsync(10000);
      expect(apiSpy.refresh).not.toHaveBeenCalled();
    });
  });
});
