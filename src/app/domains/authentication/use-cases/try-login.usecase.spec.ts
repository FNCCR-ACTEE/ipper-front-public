import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';
import { TryLoginUseCase } from './try-login.usecase';
import { MOCK_USER } from '../authentication.mock';
import { UserPermissionsResponse } from '../authentication.models';

const PERMISSIONS_RESPONSE: UserPermissionsResponse = {
  userId: 'u1',
  permissions: {
    global: {
      isInherited: false,
      sitesBatiments: [],
      energiesPdl: [],
      eclairagePublic: [],
      flotteVehicules: [],
      gestionEquipe: [],
      gestionMandats: [],
      administration: ['read'],
    },
  },
};

describe('TryLoginUseCase', () => {
  let useCase: TryLoginUseCase;
  let apiSpy: {
    getExpiresAt: Mock;
    isTokenExpired: Mock;
    scheduleRefresh: Mock;
    refreshAccessToken: Mock;
  };
  let authApiSpy: { getCurrentUser: Mock; getMyPermissions: Mock };
  let authStore: InstanceType<typeof AuthenticationStore>;

  beforeEach(() => {
    authApiSpy = {
      getCurrentUser: vi.fn().mockName('AuthenticationApiService.getCurrentUser'),
      getMyPermissions: vi.fn().mockName('AuthenticationApiService.getMyPermissions'),
    };
    authApiSpy.getMyPermissions.mockResolvedValue(PERMISSIONS_RESPONSE);
    apiSpy = {
      getExpiresAt: vi.fn().mockName('TokenService.getExpiresAt'),
      isTokenExpired: vi.fn().mockName('TokenService.isTokenExpired'),
      scheduleRefresh: vi.fn().mockName('TokenService.scheduleRefresh'),
      refreshAccessToken: vi.fn().mockName('TokenService.refreshAccessToken'),
    };

    TestBed.configureTestingModule({
      providers: [
        TryLoginUseCase,
        { provide: AuthenticationApiService, useValue: authApiSpy },
        { provide: TokenService, useValue: apiSpy },
      ],
    });

    useCase = TestBed.inject(TryLoginUseCase);
    authStore = TestBed.inject(AuthenticationStore);
  });

  it('should login successfully and schedule refresh when token is still valid', async () => {
    const expiresAt = Date.now() + 300000;
    apiSpy.getExpiresAt.mockReturnValue(expiresAt);
    apiSpy.isTokenExpired.mockReturnValue(false);
    authApiSpy.getCurrentUser.mockResolvedValue(MOCK_USER);

    await useCase.execute();

    expect(apiSpy.scheduleRefresh).toHaveBeenCalledWith(expiresAt);
    expect(apiSpy.refreshAccessToken).not.toHaveBeenCalled();
    expect(authStore.loggedIn()).toBe(true);
    expect(authStore.user()).toEqual(MOCK_USER);
  });

  it('should refresh token first when token is expired', async () => {
    apiSpy.getExpiresAt.mockReturnValue(Date.now() - 1000);
    apiSpy.isTokenExpired.mockReturnValue(true);
    apiSpy.refreshAccessToken.mockResolvedValue('new-token');
    authApiSpy.getCurrentUser.mockResolvedValue(MOCK_USER);

    await useCase.execute();

    expect(apiSpy.refreshAccessToken).toHaveBeenCalled();
    expect(apiSpy.scheduleRefresh).not.toHaveBeenCalled();
    expect(authStore.loggedIn()).toBe(true);
  });

  it('should abort when token is expired and refresh fails', async () => {
    apiSpy.getExpiresAt.mockReturnValue(Date.now() - 1000);
    apiSpy.isTokenExpired.mockReturnValue(true);
    apiSpy.refreshAccessToken.mockResolvedValue(null);

    await useCase.execute();

    expect(authApiSpy.getCurrentUser).not.toHaveBeenCalled();
    expect(authStore.loggedIn()).toBe(false);
  });

  it('should not schedule refresh if no expiresAt', async () => {
    apiSpy.getExpiresAt.mockReturnValue(null);
    authApiSpy.getCurrentUser.mockResolvedValue(MOCK_USER);

    await useCase.execute();

    expect(apiSpy.scheduleRefresh).not.toHaveBeenCalled();
    expect(apiSpy.refreshAccessToken).not.toHaveBeenCalled();
    expect(authStore.loggedIn()).toBe(true);
  });

  it('should set logInError on API failure', async () => {
    apiSpy.getExpiresAt.mockReturnValue(null);
    authApiSpy.getCurrentUser.mockRejectedValue(
      new HttpErrorResponse({
        status: 401,
        error: { detail: 'Token expired' },
      }),
    );

    await useCase.execute();

    expect(authStore.authChecked()).toBe(true);
    expect(authStore.error()).toEqual({
      status: 401,
      message: 'Token expired',
    });
    expect(authStore.loggedIn()).toBe(false);
  });

  it('should load permissions after fetching the user', async () => {
    apiSpy.getExpiresAt.mockReturnValue(null);
    authApiSpy.getCurrentUser.mockResolvedValue(MOCK_USER);

    await useCase.execute();

    expect(authApiSpy.getMyPermissions).toHaveBeenCalledTimes(1);
    expect(authStore.userPermissions()).toEqual(PERMISSIONS_RESPONSE.permissions);
  });

  it('should set logInError when permissions loading fails', async () => {
    apiSpy.getExpiresAt.mockReturnValue(null);
    authApiSpy.getCurrentUser.mockResolvedValue(MOCK_USER);
    authApiSpy.getMyPermissions.mockRejectedValue(
      new HttpErrorResponse({ status: 500, error: { detail: 'Server error' } }),
    );

    await useCase.execute();

    expect(authStore.error()).toEqual({
      status: 500,
      message: 'Server error',
    });
  });
});
