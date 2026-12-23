import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { defaultPage } from '@core/navigation/default-page';
import { IpperRoutes } from '@core/navigation/navigation.service';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { opIdFromRoute } from './op-permission.guard';

export const welcomeTutorialRedirectGuard: CanActivateFn = (route) => {
  const store = inject(WelcomeTutorialStore);
  const router = inject(Router);

  if (!store.shouldShow()) {
    return true;
  }

  store.open('first-visit');
  return router.createUrlTree([
    'app',
    opIdFromRoute(route),
    IpperRoutes.WELCOME_TUTORIAL,
  ]);
};

export const welcomeTutorialGuard: CanActivateFn = (route) => {
  const store = inject(WelcomeTutorialStore);
  const router = inject(Router);

  return (
    store.mode() !== null ||
    router.createUrlTree(['app', opIdFromRoute(route), defaultPage])
  );
};
