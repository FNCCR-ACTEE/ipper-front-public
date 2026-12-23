import { inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { AuthenticationStore } from '@domains/authentication/authentication.store';

export const OrganismeExcluStore = signalStore(
  withProps(() => ({
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    organisme: store._authStore.organismeExclu,
  })),
);
