import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PermissionAction,
  PermissionModule,
} from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';

export function opIdFromRoute(route: ActivatedRouteSnapshot): string | null {
  let current: ActivatedRouteSnapshot | null = route;
  while (current) {
    const id = current.paramMap.get('id');
    if (id) return id;
    current = current.parent;
  }
  return null;
}

export function opPermissionGuard(
  module: PermissionModule,
  action: PermissionAction,
): CanActivateFn {
  return () => {
    const authStore = inject(AuthenticationStore);
    const opStore = inject(OpStore);
    const router = inject(Router);
    const opId = opStore.selectedOpId();
    if (authStore.hasPermissions(module, action, opId)) {
      return true;
    }
    return router.createUrlTree(['/forbidden']);
  };
}
