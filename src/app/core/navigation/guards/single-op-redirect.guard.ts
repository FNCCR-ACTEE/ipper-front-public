import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { defaultPage } from '@core/navigation/default-page';
import { OpStore } from '@domains/op/op.store';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';

export const singleOpRedirectGuard: CanActivateFn = () => {
  const opStore = inject(OpStore);
  const router = inject(Router);
  const setPreferredOpUseCase = inject(SetPreferredOpUseCase);

  const resolveRoute = (): boolean | UrlTree => {
    const singleOp = opStore.singleOp();
    if (!singleOp) {
      return true;
    }
    setPreferredOpUseCase.execute(singleOp.id);
    return router.createUrlTree(['app', singleOp.id, defaultPage]);
  };

  if (opStore.opListStatus() === 'resolved') {
    return resolveRoute();
  }

  return toObservable(opStore.opListStatus).pipe(
    filter((status) => status === 'resolved' || status === 'error'),
    take(1),
    map((status) => (status === 'error' ? true : resolveRoute())),
  );
};
