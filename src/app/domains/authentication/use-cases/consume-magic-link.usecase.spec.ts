import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';
import { ConsumeMagicLinkUseCase } from './consume-magic-link.usecase';
import { MOCK_USER, MOCK_LOGIN_RESPONSE } from '../authentication.mock';

describe('ConsumeMagicLinkUseCase', () => {
  let useCase: ConsumeMagicLinkUseCase;
  let apiSpy: { consumeMagicLink: Mock; getMyPermissions: Mock };
  let tokenServiceSpy: {
    storeToken: Mock;
    storeRefreshToken: Mock;
    scheduleRefresh: Mock;
  };
  let routerSpy: { parseUrl: Mock; url: '' };
  let authStore: InstanceType<typeof AuthenticationStore>;

  function mockRouterUrl(token: string | undefined): void {
    const urlTree = new UrlTree();
    urlTree.queryParams = token === undefined ? {} : { token };
    (
      routerSpy as {
        url: string;
      }
    ).url = token === undefined ? '/magic-link' : `/magic-link?token=${token}`;
    routerSpy.parseUrl.mockReturnValue(urlTree);
  }

  beforeEach(() => {
    apiSpy = {
      consumeMagicLink: vi.fn().mockName('AuthenticationApiService.consumeMagicLink'),
      getMyPermissions: vi.fn().mockName('AuthenticationApiService.getMyPermissions'),
    };
    apiSpy.getMyPermissions.mockResolvedValue({ userId: 'u1', permissions: {} });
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
        ConsumeMagicLinkUseCase,
        { provide: AuthenticationApiService, useValue: apiSpy },
        { provide: TokenService, useValue: tokenServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    useCase = TestBed.inject(ConsumeMagicLinkUseCase);
    authStore = TestBed.inject(AuthenticationStore);
  });

  it('should consume the token, store tokens, schedule refresh and update store', async () => {
    mockRouterUrl('magic-token');
    apiSpy.consumeMagicLink.mockResolvedValue(MOCK_LOGIN_RESPONSE);
    tokenServiceSpy.storeToken.mockReturnValue(99999);

    const user = await useCase.execute();

    expect(apiSpy.consumeMagicLink).toHaveBeenCalledWith('magic-token');
    expect(tokenServiceSpy.storeToken).toHaveBeenCalledWith('test', 1);
    expect(tokenServiceSpy.storeRefreshToken).toHaveBeenCalledWith('test-refresh-token');
    expect(tokenServiceSpy.scheduleRefresh).toHaveBeenCalledWith(99999);
    expect(user).toEqual(MOCK_USER);
    expect(authStore.loggedIn()).toBe(true);
    expect(authStore.user()).toEqual(MOCK_USER);
  });

  it('should throw when the token query param is missing', async () => {
    mockRouterUrl(undefined);

    await expect(useCase.execute()).rejects.toThrowError('Missing magic link token');
    expect(apiSpy.consumeMagicLink).not.toHaveBeenCalled();
  });

  it('should propagate API errors', async () => {
    mockRouterUrl('expired-token');
    apiSpy.consumeMagicLink.mockRejectedValue(new Error('API error'));

    await expect(useCase.execute()).rejects.toThrowError('API error');
  });

  it('should still resolve when permissions loading fails', async () => {
    mockRouterUrl('magic-token');
    apiSpy.consumeMagicLink.mockResolvedValue(MOCK_LOGIN_RESPONSE);
    tokenServiceSpy.storeToken.mockReturnValue(99999);
    apiSpy.getMyPermissions.mockRejectedValue(new Error('permissions failure'));
    vi.spyOn(console, 'error');

    const user = await useCase.execute();

    expect(user).toEqual(MOCK_USER);
    expect(authStore.loggedIn()).toBe(true);
    expect(console.error).toHaveBeenCalled();
  });
});
