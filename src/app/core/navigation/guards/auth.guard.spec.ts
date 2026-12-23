import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { RouterStateSnapshot, UrlTree } from '@angular/router';
import { signal, WritableSignal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { TryLoginUseCase } from '@domains/authentication/use-cases/try-login.usecase';
import { User } from '@domains/authentication/authentication.models';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let authCheckedSignal: WritableSignal<boolean>;
  let userSignal: WritableSignal<User | null>;
  let loggedInSignal: WritableSignal<boolean>;
  let tryLoginSpy: Mock;

  const mockRouterState = { url: '/admin/utilisateurs' } as RouterStateSnapshot;

  const mockUser: User = {
    id: '1',
    email: 'test@test.com',
    isActive: true,
    isPending: false,
    created_at: '2024-01-01',
    proconnectSiret: '12345',
    prenom: 'Test',
    nom: 'User',
    roles: [],
  };

  beforeEach(() => {
    authCheckedSignal = signal(true);
    userSignal = signal<User | null>(null);
    loggedInSignal = signal(false);
    tryLoginSpy = vi.fn().mockReturnValue(Promise.resolve());

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthenticationStore,
          useValue: {
            authChecked: authCheckedSignal,
            user: userSignal,
            loggedIn: loggedInSignal,
          },
        },
        {
          provide: TryLoginUseCase,
          useValue: { execute: tryLoginSpy },
        },
      ],
    });

    sessionStorage.removeItem('redirectUrl');
  });

  function runGuard(): Promise<boolean | UrlTree> {
    return TestBed.runInInjectionContext(() =>
      authGuard(null!, mockRouterState),
    ) as Promise<boolean | UrlTree>;
  }

  it('should allow access when user is authenticated', async () => {
    userSignal.set(mockUser);
    loggedInSignal.set(true);

    const result = await runGuard();

    expect(result).toBe(true);
  });

  it('should redirect to /login and store redirectUrl when user is not authenticated', async () => {
    userSignal.set(null);
    loggedInSignal.set(false);

    const result = await runGuard();

    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/login');
    expect(sessionStorage.getItem('redirectUrl')).toBe('/admin/utilisateurs');
  });

  it('should redirect pending users to /premiere-connexion', async () => {
    userSignal.set({ ...mockUser, isActive: false, isPending: true });
    loggedInSignal.set(true);

    const result = await runGuard();

    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/premiere-connexion');
  });

  it('should allow pending users to access /premiere-connexion', async () => {
    userSignal.set({ ...mockUser, isActive: false, isPending: true });
    loggedInSignal.set(true);

    const result = (await TestBed.runInInjectionContext(() =>
      authGuard(null!, {
        url: '/premiere-connexion',
      } as RouterStateSnapshot),
    )) as boolean | UrlTree;

    expect(result).toBe(true);
  });

  it('should redirect active users away from /premiere-connexion to /app', async () => {
    userSignal.set(mockUser);
    loggedInSignal.set(true);

    const result = (await TestBed.runInInjectionContext(() =>
      authGuard(null!, {
        url: '/premiere-connexion',
      } as RouterStateSnapshot),
    )) as boolean | UrlTree;

    expect(result).toBeInstanceOf(UrlTree);
    expect((result as UrlTree).toString()).toBe('/app');
  });

  it('should call tryLogin.execute when authChecked is false', async () => {
    authCheckedSignal.set(false);
    userSignal.set(mockUser);
    loggedInSignal.set(true);

    await runGuard();

    expect(tryLoginSpy).toHaveBeenCalled();
  });

  it('should not call tryLogin.execute when authChecked is true', async () => {
    userSignal.set(mockUser);
    loggedInSignal.set(true);

    await runGuard();

    expect(tryLoginSpy).not.toHaveBeenCalled();
  });
});
