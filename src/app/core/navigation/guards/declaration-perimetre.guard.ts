import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { OpApiService } from '@domains/op/op.api';
import { defaultPage } from '@core/navigation/default-page';
import { opIdFromRoute } from './op-permission.guard';

export const declarationPerimetreGuard: CanActivateFn = async (
  route: ActivatedRouteSnapshot,
) => {
  const opApiService = inject(OpApiService);
  const router = inject(Router);

  const opId = opIdFromRoute(route);

  if (!opId) {
    return router.createUrlTree(['/organismes-publics']);
  }

  const { isAdmin } = await opApiService.checkDeclarationEnfants(opId);
  if (isAdmin) {
    return true;
  }

  return router.createUrlTree(['app', opId, defaultPage]);
};
