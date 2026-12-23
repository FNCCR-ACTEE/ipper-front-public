import type { Mock } from 'vitest';
import { computed, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { within } from '@testing-library/angular';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';
import { IdentityProviderLoginComponent } from './identity-provider-login.component';

describe('IdentityProviderLoginComponent', () => {
  let facade: {
    loginErrorMessage: ReturnType<typeof signal<string | null>>;
    canLogin: ReturnType<typeof signal<boolean>>;
    authProviderName: ReturnType<typeof signal<string>>;
    isProconnect: ReturnType<typeof computed<boolean>>;
    login: Mock;
    openProconnectWebsite: Mock;
  };

  async function renderLogin(
    authProviderName: string,
    canLogin = true,
  ): Promise<ReturnType<typeof within>> {
    const name = signal(authProviderName);
    facade = {
      loginErrorMessage: signal(null),
      canLogin: signal(canLogin),
      authProviderName: name,
      isProconnect: computed(() => name().trim().toLowerCase() === 'proconnect'),
      login: vi.fn().mockName('AuthenticationFacade.login'),
      openProconnectWebsite: vi
        .fn()
        .mockName('AuthenticationFacade.openProconnectWebsite'),
    };

    await TestBed.configureTestingModule({
      imports: [IdentityProviderLoginComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthenticationFacade, useValue: facade },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(IdentityProviderLoginComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return within(fixture.nativeElement as HTMLElement);
  }

  describe('with ProConnect', () => {
    it.each(['ProConnect', 'proconnect'])(
      'should show the official ProConnect button for "%s"',
      async (name) => {
        // GIVEN the backend names ProConnect
        const view = await renderLogin(name);

        // THEN the official button and its explanation link are shown
        expect(
          view.getByRole('button', { name: "S'identifier avec ProConnect" }),
        ).toBeEnabled();
        expect(
          view.getByRole('button', { name: 'Qu’est-ce que ProConnect ?' }),
        ).toBeInTheDocument();
        expect(view.queryByText(/Se connecter avec/)).not.toBeInTheDocument();
        expect(
          view.getByText(/En poursuivant avec FranceConnect Pro/),
        ).toBeInTheDocument();
      },
    );

    it('should start the login when the ProConnect button is clicked', async () => {
      // GIVEN the ProConnect button
      const view = await renderLogin('ProConnect');

      // WHEN it is clicked
      view.getByRole('button', { name: "S'identifier avec ProConnect" }).click();

      // THEN the login starts
      expect(facade.login).toHaveBeenCalledTimes(1);
    });
  });

  describe('with another provider', () => {
    it('should show a generic button named after the provider, without the ProConnect link', async () => {
      // GIVEN the backend names Keycloak
      const view = await renderLogin('Keycloak');

      // THEN a generic button is shown, nothing from ProConnect
      expect(
        view.getByRole('button', { name: 'Se connecter avec Keycloak' }),
      ).toBeEnabled();
      expect(view.queryByText(/ProConnect/)).not.toBeInTheDocument();
      expect(view.getByText(/En poursuivant avec Keycloak/)).toBeInTheDocument();
    });

    it('should start the login when the generic button is clicked', async () => {
      // GIVEN the generic button
      const view = await renderLogin('Keycloak');

      // WHEN it is clicked
      view.getByRole('button', { name: 'Se connecter avec Keycloak' }).click();

      // THEN the login starts
      expect(facade.login).toHaveBeenCalledTimes(1);
    });

    it('should keep a disabled button while the configuration is loading', async () => {
      // GIVEN a configuration not loaded yet
      const view = await renderLogin('', false);

      // THEN the login cannot start yet
      expect(view.getByRole('button', { name: 'Se connecter' })).toBeDisabled();
    });
  });
});
