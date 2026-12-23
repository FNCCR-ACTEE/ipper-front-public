import { computed, inject } from '@angular/core';
import { withStorageSync } from '@angular-architects/ngrx-toolkit';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { getConnectedUserRoleLabel } from './sidebar.utils';

const initialSidebarState = {
  minimized: false,
};

export const SidebarStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
  })),
  withState(initialSidebarState),
  withStorageSync({
    key: 'ipper.sidebar',
    select: ({ minimized }) => ({ minimized }),
  }),
  withComputed((store) => ({
    selectedOpColor: store._opStore.selectedOpColor,
    connectedUserRoleLabel: computed(() =>
      getConnectedUserRoleLabel(
        store._authStore.connectedUser(),
        store._opStore.selectedOpId(),
      ),
    ),
  })),
  withMethods((store) => ({
    toggle: () => patchState(store, { minimized: !store.minimized() }),
  })),
);
