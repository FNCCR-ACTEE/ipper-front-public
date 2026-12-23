import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const magicLinkTokenGuard: CanActivateFn = (route) => {
  if (!route.queryParamMap.get('token')) {
    return inject(Router).createUrlTree(['/login']);
  }
  return true;
};
