import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { OpStore } from '../../../domains/op/op.store';

export const noAccessGuard: CanActivateFn = () => {
  const opStore = inject(OpStore);
  const router = inject(Router);

  if (opStore.opListStatus() === 'resolved') {
    return resolveAccess(opStore, router);
  }

  return toObservable(opStore.opListStatus).pipe(
    filter((status) => status === 'resolved' || status === 'error'),
    take(1),
    map((status) => {
      if (status === 'error') {
        return true;
      }
      return resolveAccess(opStore, router);
    }),
  );
};

function resolveAccess(
  opStore: InstanceType<typeof OpStore>,
  router: Router,
): boolean | UrlTree {
  if (opStore.opListEntities().length === 0) {
    return router.createUrlTree(['/no-access']);
  }
  return true;
}
