import { computed, inject } from '@angular/core';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { isUserModule, toProfileView } from './mon-profil.utils';

export const MonProfilStore = signalStore(
  withProps(() => ({
    _authStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
    _permissionsStore: inject(UserPermissionsStore),
    _today: new Date(),
  })),
  withComputed((store) => ({
    visibleModules: computed(() => {
      const modules = store._permissionsStore.matrix().modules.filter(isUserModule);
      const canViewAdministration = store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.READ,
        store._opStore.selectedOpId(),
      );
      return canViewAdministration
        ? modules
        : modules.filter((module) => module !== PERMISSION_MODULE.ADMINISTRATION);
    }),
  })),
  withComputed((store) => ({
    profile: computed(() => {
      const user = store._authStore.connectedUser();
      return user
        ? toProfileView(
            user,
            store._opStore.selectedOpData(),
            {
              roles: store._permissionsStore.matrix().roles,
              modules: store.visibleModules(),
            },
            store._today,
          )
        : null;
    }),
    initials: store._authStore.connectedUserInitials,
  })),
  withComputed((store) => ({
    collectivite: computed(() => store.profile()?.collectivites[0] ?? null),
  })),
  withComputed((store) => ({
    isAdmin: computed(() => store.collectivite()?.isAdminRole ?? false),
    permissionRows: computed(() => store.collectivite()?.permissionRows ?? []),
  })),
);
