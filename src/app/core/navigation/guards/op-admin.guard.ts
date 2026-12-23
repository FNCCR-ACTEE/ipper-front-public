import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { canManageRemoteAccess } from '@domains/team-management/team-management.utils';
import { OpStore } from '@domains/op/op.store';
import { opIdFromRoute } from './op-permission.guard';

export const opAdminGuard: CanActivateFn = (route) => {
  const authStore = inject(AuthenticationStore);
  const opStore = inject(OpStore);
  const router = inject(Router);
  const opId = opIdFromRoute(route) ?? opStore.selectedOpId();
  if (canManageRemoteAccess(authStore.userPermissions(), opId)) {
    return true;
  }
  if (!opId) {
    return router.createUrlTree(['/forbidden']);
  }
  return router.createUrlTree(['/app', opId, 'gestion-equipe']);
};
