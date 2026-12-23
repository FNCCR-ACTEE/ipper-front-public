import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';
import { AuthorizeUseCase } from './authorize.usecase';
import { MOCK_USER, MOCK_LOGIN_RESPONSE } from '../authentication.mock';
import { UserPermissionsResponse } from '../authentication.models';
import { OrganismeExcluError } from '../authentication.utils';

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

describe('AuthorizeUseCase', () => {
  let useCase: AuthorizeUseCase;
  let apiSpy: { login: Mock; getMyPermissions: Mock };
  let tokenServiceSpy: {
    storeToken: Mock;
    storeRefreshToken: Mock;
    scheduleRefresh: Mock;
  };
  let routerSpy: { parseUrl: Mock; url: '' };
  let authStore: InstanceType<typeof AuthenticationStore>;

  function mockRouterUrl(code: string, state: string): void {
    const urlTree = new UrlTree();
    urlTree.queryParams = { code, state };
    (
      routerSpy as {
        url: string;
      }
    ).url = `/authorize?code=${code}&state=${state}`;
    routerSpy.parseUrl.mockReturnValue(urlTree);
  }

  beforeEach(() => {
    apiSpy = {
      login: vi.fn().mockName('AuthenticationApiService.login'),
      getMyPermissions: vi.fn().mockName('AuthenticationApiService.getMyPermissions'),
    };
    apiSpy.getMyPermissions.mockResolvedValue(PERMISSIONS_RESPONSE);
    tokenServiceSpy = {
      storeToken: vi.fn().mockName('TokenService.storeToken'),
      storeRefreshToken: vi.fn().mockName('TokenService.storeRefreshToken'),
      scheduleRefresh: vi.fn().mockName('TokenService.scheduleRefresh'),
    };
    routerSpy = {
      parseUrl: vi.fn().mockName('Router.parseUrl'),
      url: '',
    };

    TestBed.configureTestingModule({
      providers: [
        AuthorizeUseCase,
        { provide: AuthenticationApiService, useValue: apiSpy },
        { provide: TokenService, useValue: tokenServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    useCase = TestBed.inject(AuthorizeUseCase);
    authStore = TestBed.inject(AuthenticationStore);
  });

  afterEach(() => {
    localStorage.removeItem('nonce');
    localStorage.removeItem('state');
  });

  it('should validate state, login, store tokens, schedule refresh and update store', async () => {
    localStorage.setItem('state', 'valid-state');
    localStorage.setItem('nonce', 'stored-nonce');
    mockRouterUrl('code', 'valid-state');
    apiSpy.login.mockResolvedValue(MOCK_LOGIN_RESPONSE);
    tokenServiceSpy.storeToken.mockReturnValue(99999);

    const user = await useCase.execute();

    expect(apiSpy.login).toHaveBeenCalledWith({ code: 'code', nonce: 'stored-nonce' });
    expect(tokenServiceSpy.storeToken).toHaveBeenCalledWith('test', 1);
    expect(tokenServiceSpy.storeRefreshToken).toHaveBeenCalledWith('test-refresh-token');
    expect(tokenServiceSpy.scheduleRefresh).toHaveBeenCalledWith(99999);
    expect(user).toEqual(MOCK_USER);
    expect(authStore.loggedIn()).toBe(true);
    expect(authStore.user()).toEqual(MOCK_USER);
    expect(localStorage.getItem('state')).toBeNull();
  });

  it('should throw and set error when state is invalid', async () => {
    localStorage.setItem('state', 'different-state');
    mockRouterUrl('code', 'wrong-state');

    await expect(useCase.execute()).rejects.toThrowError('Invalid state');
    expect(authStore.error()).toEqual({
      status: 401,
      message: 'Le code "state" ne correspond pas',
    });
    expect(apiSpy.login).not.toHaveBeenCalled();
  });

  it('should propagate API errors', async () => {
    localStorage.setItem('state', 'valid-state');
    localStorage.setItem('nonce', 'stored-nonce');
    mockRouterUrl('code', 'valid-state');
    apiSpy.login.mockRejectedValue(new Error('API error'));

    await expect(useCase.execute()).rejects.toThrowError('API error');
  });

  it('should store the excluded organisme and throw an OrganismeExcluError on a 403 OrganismeExcluError', async () => {
    localStorage.setItem('state', 'valid-state');
    localStorage.setItem('nonce', 'stored-nonce');
    mockRouterUrl('code', 'valid-state');
    apiSpy.login.mockRejectedValue(
      new HttpErrorResponse({
        status: 403,
        error: {
          message: "Votre organisme n'a pas accès à IPPER.",
          name: 'OrganismeExcluError',
          status_code: 403,
          details: {
            siren: '130005457',
            nom: 'UNIVERSITE DE STRASBOURG',
            email: 'jean.dupont@unistra.fr',
            logoutUrl: 'https://proconnect.gouv.fr/session/end?id_token_hint=abc',
          },
        },
      }),
    );

    await expect(useCase.execute()).rejects.toBeInstanceOf(OrganismeExcluError);
    expect(authStore.organismeExclu()).toEqual({
      siren: '130005457',
      nom: 'UNIVERSITE DE STRASBOURG',
      email: 'jean.dupont@unistra.fr',
      logoutUrl: 'https://proconnect.gouv.fr/session/end?id_token_hint=abc',
      message: "Votre organisme n'a pas accès à IPPER.",
    });
    expect(authStore.loggedIn()).toBe(false);
    expect(tokenServiceSpy.storeToken).not.toHaveBeenCalled();
  });

  it('should propagate other 403 errors untouched', async () => {
    localStorage.setItem('state', 'valid-state');
    localStorage.setItem('nonce', 'stored-nonce');
    mockRouterUrl('code', 'valid-state');
    const error = new HttpErrorResponse({ status: 403, error: { message: 'Forbidden' } });
    apiSpy.login.mockRejectedValue(error);

    await expect(useCase.execute()).rejects.toBe(error);
    expect(authStore.organismeExclu()).toBeNull();
  });

  it('should load user permissions after a successful login', async () => {
    localStorage.setItem('state', 'valid-state');
    localStorage.setItem('nonce', 'stored-nonce');
    mockRouterUrl('code', 'valid-state');
    apiSpy.login.mockResolvedValue(MOCK_LOGIN_RESPONSE);
    tokenServiceSpy.storeToken.mockReturnValue(99999);

    await useCase.execute();

    expect(apiSpy.getMyPermissions).toHaveBeenCalledTimes(1);
    expect(authStore.userPermissions()).toEqual(PERMISSIONS_RESPONSE.permissions);
  });

  it('should still resolve when permissions loading fails', async () => {
    localStorage.setItem('state', 'valid-state');
    localStorage.setItem('nonce', 'stored-nonce');
    mockRouterUrl('code', 'valid-state');
    apiSpy.login.mockResolvedValue(MOCK_LOGIN_RESPONSE);
    tokenServiceSpy.storeToken.mockReturnValue(99999);
    apiSpy.getMyPermissions.mockRejectedValue(new Error('permissions failure'));
    vi.spyOn(console, 'error');

    const user = await useCase.execute();

    expect(user).toEqual(MOCK_USER);
    expect(authStore.loggedIn()).toBe(true);
    expect(console.error).toHaveBeenCalled();
  });
});
