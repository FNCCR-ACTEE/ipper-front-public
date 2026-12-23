import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AuthenticationApiService } from '@domains/authentication/authentication.api';
import { signal } from '@angular/core';
import { ServerConfigApiService } from '@domains/authentication/server-config.api';
import { InitiateLoginUseCase } from '@domains/authentication/use-cases/initiate-login.usecase';
import { AuthorizeUseCase } from '@domains/authentication/use-cases/authorize.usecase';
import { NavigationService } from '@core/navigation/navigation.service';
import { MOCK_USER } from '@domains/authentication/authentication.mock';
import { OrganismeExcluError } from '@domains/authentication/authentication.utils';
import { AuthenticationFacade } from './authentication.facade';

describe('AuthenticationFacade', () => {
  let facade: AuthenticationFacade;
  let authStore: InstanceType<typeof AuthenticationStore>;
  let initiateLoginSpy: { execute: Mock };
  let authorizeSpy: { execute: Mock };
  let navigationSpy: { navigateAfterLogin: Mock; goTo: Mock };
  let configReady: ReturnType<typeof signal<boolean>>;

  beforeEach(() => {
    initiateLoginSpy = {
      execute: vi.fn().mockName('InitiateLoginUseCase.execute'),
    };
    authorizeSpy = {
      execute: vi.fn().mockName('AuthorizeUseCase.execute'),
    };
    navigationSpy = {
      navigateAfterLogin: vi.fn().mockName('NavigationService.navigateAfterLogin'),
      goTo: vi.fn().mockName('NavigationService.goTo'),
    };

    configReady = signal(true);

    TestBed.configureTestingModule({
      providers: [
        AuthenticationFacade,
        { provide: ServerConfigApiService, useValue: { isReady: configReady } },
        {
          provide: AuthenticationApiService,
          useValue: {
            inviteBatch: vi.fn().mockName('AuthenticationApiService.inviteBatch'),
          },
        },
        { provide: InitiateLoginUseCase, useValue: initiateLoginSpy },
        { provide: AuthorizeUseCase, useValue: authorizeSpy },
        { provide: NavigationService, useValue: navigationSpy },
      ],
    });

    facade = TestBed.inject(AuthenticationFacade);
    authStore = TestBed.inject(AuthenticationStore);
  });

  describe('loginErrorMessage', () => {
    it('should return null when no error', () => {
      expect(facade.loginErrorMessage()).toBeNull();
    });

    it('should return message for 403 errors', () => {
      authStore.setLoginError({ status: 403, message: 'Accès refusé' });

      expect(facade.loginErrorMessage()).toBe('Accès refusé');
    });

    it('should return null for non-403 errors', () => {
      authStore.setLoginError({ status: 401, message: 'Unauthorized' });

      expect(facade.loginErrorMessage()).toBeNull();
    });
  });

  describe('login', () => {
    it('should call InitiateLoginUseCase.execute', () => {
      facade.login();

      expect(initiateLoginSpy.execute).toHaveBeenCalledTimes(1);
    });

    it('should allow the login once the identity provider configuration is loaded', () => {
      // GIVEN a configuration still loading
      configReady.set(false);
      expect(facade.canLogin()).toBe(false);

      // WHEN it is loaded
      configReady.set(true);

      // THEN the login button can be used
      expect(facade.canLogin()).toBe(true);
    });
  });

  describe('authorize', () => {
    it('should navigate after login on success', async () => {
      authorizeSpy.execute.mockResolvedValue(MOCK_USER);

      await facade.authorize();

      expect(authorizeSpy.execute).toHaveBeenCalledTimes(1);
      expect(navigationSpy.navigateAfterLogin).toHaveBeenCalledWith(MOCK_USER);
    });

    it('should navigate to login on failure', async () => {
      authorizeSpy.execute.mockRejectedValue(new Error('Auth failed'));

      await facade.authorize();

      expect(navigationSpy.goTo).toHaveBeenCalledWith('login');
    });

    it('should navigate to the organisme-non-reconnu page when the organisme is excluded', async () => {
      authorizeSpy.execute.mockRejectedValue(
        new OrganismeExcluError({
          siren: '130005457',
          nom: 'UNIVERSITE DE STRASBOURG',
          email: 'jean.dupont@unistra.fr',
          logoutUrl: 'https://proconnect.gouv.fr/session/end?id_token_hint=abc',
          message: "Votre organisme n'a pas accès à IPPER.",
        }),
      );

      await facade.authorize();

      expect(navigationSpy.goTo).toHaveBeenCalledWith('organisme-non-reconnu');
      expect(navigationSpy.goTo).not.toHaveBeenCalledWith('login');
    });

    it('should not navigate after login on failure', async () => {
      authorizeSpy.execute.mockRejectedValue(new Error('Auth failed'));

      await facade.authorize();

      expect(navigationSpy.navigateAfterLogin).not.toHaveBeenCalled();
    });
  });

  describe('openProconnectWebsite', () => {
    it('should open ProConnect website in a new tab', () => {
      vi.spyOn(window, 'open');

      facade.openProconnectWebsite();

      expect(window.open).toHaveBeenCalledWith(
        'https://www.proconnect.gouv.fr/',
        '_blank',
      );
    });
  });
});
