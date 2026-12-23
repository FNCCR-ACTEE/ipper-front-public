import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';

/** La page « organisme non reconnu » n'a de sens qu'après un login refusé (403 `OrganismeExcluError`). */
export const organismeExcluGuard: CanActivateFn = () => {
  const authStore = inject(AuthenticationStore);

  return authStore.organismeExclu() !== null || inject(Router).createUrlTree(['/login']);
};
