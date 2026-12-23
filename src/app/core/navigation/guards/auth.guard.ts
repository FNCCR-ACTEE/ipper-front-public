import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { TryLoginUseCase } from '@domains/authentication/use-cases/try-login.usecase';

export const authGuard: CanActivateFn = async (_route, routerState) => {
  const authStore = inject(AuthenticationStore);
  const tryLogin = inject(TryLoginUseCase);
  const router = inject(Router);

  if (!authStore.authChecked()) {
    await tryLogin.execute();
  }

  const user = authStore.user();
  if (user !== null && authStore.loggedIn()) {
    if (user.isPending && routerState.url !== '/premiere-connexion') {
      return router.createUrlTree(['/premiere-connexion']);
    }
    if (!user.isPending && routerState.url === '/premiere-connexion') {
      return router.createUrlTree(['/app']);
    }
    return true;
  }

  sessionStorage.setItem('redirectUrl', routerState.url);
  return router.createUrlTree(['/login']);
};
