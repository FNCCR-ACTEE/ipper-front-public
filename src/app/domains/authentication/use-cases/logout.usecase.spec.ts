import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationApiService } from '../authentication.api';
import { TokenService } from '../token.service';
import { AuthenticationStore } from '../authentication.store';
import { LogoutUseCase } from './logout.usecase';
import { MOCK_USER } from '../authentication.mock';

describe('LogoutUseCase', () => {
  let useCase: LogoutUseCase;
  let apiSpy: { logout: Mock };
  let tokenServiceSpy: { cancelRefreshTimer: Mock; clearToken: Mock };
  let routerSpy: { navigate: Mock };
  let authStore: InstanceType<typeof AuthenticationStore>;

  beforeEach(() => {
    apiSpy = {
      logout: vi.fn().mockName('AuthenticationApiService.logout'),
    };
    tokenServiceSpy = {
      cancelRefreshTimer: vi.fn().mockName('TokenService.cancelRefreshTimer'),
      clearToken: vi.fn().mockName('TokenService.clearToken'),
    };
    routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
    };

    TestBed.configureTestingModule({
      providers: [
        LogoutUseCase,
        { provide: AuthenticationApiService, useValue: apiSpy },
        { provide: TokenService, useValue: tokenServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    useCase = TestBed.inject(LogoutUseCase);
    authStore = TestBed.inject(AuthenticationStore);
  });

  afterEach(() => {
    localStorage.removeItem('nonce');
    localStorage.removeItem('state');
  });

  it('should cancel the refresh timer before calling the API', async () => {
    apiSpy.logout.mockResolvedValue({ logout_url: '' });

    await useCase.execute();

    expect(
      Math.min(...vi.mocked(tokenServiceSpy.cancelRefreshTimer).mock.invocationCallOrder),
    ).toBeLessThan(Math.min(...vi.mocked(apiSpy.logout).mock.invocationCallOrder));
  });

  it('should clear tokens and localStorage items after API call', async () => {
    localStorage.setItem('nonce', 'test-nonce');
    localStorage.setItem('state', 'test-state');
    localStorage.setItem('authorized', 'swagger-persisted-auth');
    apiSpy.logout.mockResolvedValue({ logout_url: '' });

    await useCase.execute();

    expect(tokenServiceSpy.clearToken).toHaveBeenCalled();
    expect(localStorage.getItem('nonce')).toBeNull();
    expect(localStorage.getItem('state')).toBeNull();
    expect(localStorage.getItem('authorized')).toBeNull();
  });

  it('should reset the authentication store', async () => {
    authStore.setLoginState(MOCK_USER);
    apiSpy.logout.mockResolvedValue({ logout_url: '' });

    await useCase.execute();

    expect(authStore.loggedIn()).toBe(false);
    expect(authStore.user()).toBeNull();
  });

  it('should navigate to login when no logout URL is returned', async () => {
    apiSpy.logout.mockResolvedValue({ logout_url: '' });

    await useCase.execute();

    expect(routerSpy.navigate).toHaveBeenCalledWith(['login']);
  });

  it('should navigate to login when API returns null response', async () => {
    apiSpy.logout.mockResolvedValue(null as never);

    await useCase.execute();

    expect(routerSpy.navigate).toHaveBeenCalledWith(['login']);
  });
});
