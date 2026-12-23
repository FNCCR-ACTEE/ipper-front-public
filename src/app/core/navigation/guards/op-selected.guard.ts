import { inject } from '@angular/core';
import { CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { defaultPage } from '@core/navigation/default-page';
import { OpStore } from '../../../domains/op/op.store';
import { SetPreferredOpUseCase } from '../../../domains/op/use-cases/setPreferredOp.usecase';

export const opSelectedGuard: CanActivateFn = (_route, state) => {
  const opStore = inject(OpStore);
  const router = inject(Router);
  const setPreferredOpUseCase = inject(SetPreferredOpUseCase);

  if (opStore.opListStatus() === 'resolved') {
    return resolveRoute(opStore, router, state, setPreferredOpUseCase);
  }

  return toObservable(opStore.opListStatus).pipe(
    filter((s) => s === 'resolved' || s === 'error'),
    take(1),
    map((s) => {
      if (s === 'error') {
        return router.createUrlTree(['/organismes-publics']);
      }
      return resolveRoute(opStore, router, state, setPreferredOpUseCase);
    }),
  );
};

function extractOpIdFromUrl(url: string): string | undefined {
  // URL: /app/:id/accueil → segments: ['', 'app', ':id', 'accueil']
  const segments = url.split('/');
  return segments.length > 2 ? segments[2] : undefined;
}

function resolveRoute(
  opStore: InstanceType<typeof OpStore>,
  router: Router,
  state: RouterStateSnapshot,
  setPreferredOpUseCase: SetPreferredOpUseCase,
): boolean | UrlTree {
  if (state.url !== '/app') {
    const opIdFromRoute = extractOpIdFromUrl(state.url);

    if (opIdFromRoute && opStore.opListEntityMap()[opIdFromRoute]) {
      setPreferredOpUseCase.execute(opIdFromRoute);
      return true;
    }

    return router.createUrlTree(['/organismes-publics']);
  }

  const preferredOpId = window.localStorage.getItem('preferredOp');
  if (preferredOpId && opStore.opListEntityMap()[preferredOpId]) {
    setPreferredOpUseCase.execute(preferredOpId);
    return router.createUrlTree(['app', preferredOpId, defaultPage]);
  }

  const singleOp = opStore.singleOp();
  if (singleOp) {
    setPreferredOpUseCase.execute(singleOp.id);
    return router.createUrlTree(['app', singleOp.id, defaultPage]);
  }

  return router.createUrlTree(['/organismes-publics']);
}
