import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';
import { UserPermissionsApiService } from './user-permissions.api';
import { EMPTY_USER_PERMISSIONS_MATRIX } from './user-permissions.models';

export const UserPermissionsStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _api: inject(UserPermissionsApiService),
  })),
  withComputed((store) => ({
    matrix: computed(() =>
      store._api.userPermissionsMatrixResource.hasValue()
        ? store._api.userPermissionsMatrixResource.value()
        : EMPTY_USER_PERMISSIONS_MATRIX,
    ),
  })),
  withComputed((store) => ({
    getRoles: computed(() => Object.keys(store.matrix().roles)),
  })),
  withMethods((store) => ({
    reload: (): void => {
      store._api.userPermissionsMatrixResource.reload();
    },
  })),
);
