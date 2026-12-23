import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';

import { TeamManagementStore } from '@domains/team-management/team-management.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
  User,
  isGlobalRole,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { OpStore } from '@domains/op/op.store';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import {
  UserCollectiviteView,
  UserDetailView,
  UserRoleOption,
} from '@shared/models/user-details.model';
import {
  getUserRoleForOp,
  isAdminRole,
  mapAdminUserToUser,
  toPermissionRows,
  toRoleOption,
} from '@domains/team-management/team-management.utils';
import { TypeOP } from '@domains/op/op.models';
import { TeamPermissionRow } from '@domains/team-management/team-permission.model';
import { UserRole } from '@domains/authentication/authentication.models';
import { MutationResult } from '@angular-architects/ngrx-toolkit';

interface TeamManagementUserState {
  selectedUserId: string | undefined;
  selectedRole: UserRole | null;
  isRoleEditMode: boolean;
}

const initialState: TeamManagementUserState = {
  selectedUserId: undefined,
  selectedRole: null,
  isRoleEditMode: false,
};

export const TeamManagementUserStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _teamManagementStore: inject(TeamManagementStore),
    _opStore: inject(OpStore),
    _userPermissionsStore: inject(UserPermissionsStore),
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    selectedOpId: store._opStore.selectedOpId,
    selectedOp: store._opStore.selectedOpData,
    canWrite: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.GESTION_EQUIPE,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
    canDelete: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.GESTION_EQUIPE,
        PERMISSION_ACTION.DELETE,
        opId,
      );
    }),
    isCurrentUser: computed(
      () =>
        store.selectedUserId() !== undefined &&
        store.selectedUserId() === store._authStore.connectedUserId(),
    ),
    visibleModules: computed(() => {
      const modules = store._userPermissionsStore.matrix().modules;
      const canViewAdministration = store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.READ,
        store._opStore.selectedOpId(),
      );
      return canViewAdministration
        ? modules
        : modules.filter((m) => m !== PERMISSION_MODULE.ADMINISTRATION);
    }),
    selectedUser: computed((): User | null => {
      const id = store.selectedUserId();

      const rawUser = store._teamManagementStore.members().find((m) => m.id === id);
      if (rawUser) {
        return mapAdminUserToUser(rawUser);
      }

      return null;
    }),
    roleOptions: computed((): UserRoleOption[] =>
      store._userPermissionsStore
        .getRoles()
        .filter((role) => !isGlobalRole(role))
        .map((role) => toRoleOption(role)),
    ),
  })),
  withComputed((store) => ({
    selectedUserRoleForOp: computed((): string | null => {
      const member = store.selectedUser();
      if (!member) {
        return null;
      }
      return getUserRoleForOp(member, store._opStore.selectedOpId());
    }),
  })),
  withComputed((store) => ({
    isAdminRole: computed(() => isAdminRole(store.selectedUserRoleForOp())),
  })),
  withComputed((store) => ({
    selectedUserDetail: computed((): UserDetailView | null => {
      const member = store.selectedUser();

      if (member) {
        const collectivites = member.roles
          .filter((role) => role.opDetail !== null)
          .map((role) => {
            const opId = role.opDetail?.id ?? '';
            return {
              id: opId,
              nom: role.opDetail?.nom ?? '',
              siren: opId,
              typeOp: role.opDetail?.typeOp ?? TypeOP.COMMUNE,
              currentRole: role.role,
              displayRoleLabel: getUserRoleDisplayLabel(role.role),
              isAdminRole: isAdminRole(role.role),
              collectivitesEnfant: store._opStore
                .selectedOpData()
                ?.children.map((opChild) => ({
                  name: opChild.nom,
                  siren: opChild.id,
                })),
              permissionRows: toPermissionRows(
                role.role,
                store._userPermissionsStore.matrix().roles,
                store.visibleModules(),
              ),
            };
          });

        return {
          ...member,
          lastLoginLabel: member.lastLoginAt
            ? new Date(member.lastLoginAt).toLocaleDateString('fr-FR')
            : '',
          createdAtLabel: new Date(member.created_at).toLocaleDateString('fr-FR'),
          collectivites,
        };
      }

      return null;
    }),
  })),
  withComputed((store) => ({
    userInitials: computed(() => {
      const member = store.selectedUser();
      if (!member) {
        return '';
      }
      return `${member.prenom.charAt(0)}${member.nom.charAt(0)}`.toUpperCase();
    }),
    selectedCollectivite: computed((): UserCollectiviteView | null => {
      const user = store.selectedUserDetail();
      const selectedOpId = store.selectedOpId();
      if (user) {
        return (
          user.collectivites.find((collectivite) => collectivite.id === selectedOpId) ??
          user.collectivites[0] ??
          null
        );
      }

      return null;
    }),
  })),
  withComputed((store) => ({
    permissionRows: computed((): TeamPermissionRow[] => {
      if (store.selectedRole() !== null) {
        return toPermissionRows(
          store.selectedRole(),
          store._userPermissionsStore.matrix().roles,
          store.visibleModules(),
        );
      }

      const collectivite = store.selectedCollectivite();

      if (collectivite) {
        return collectivite.permissionRows;
      }

      return [];
    }),
    hasChildren: computed(() => {
      const selectedCollectivite = store.selectedCollectivite();
      return (
        selectedCollectivite?.collectivitesEnfant &&
        selectedCollectivite.collectivitesEnfant.length > 0
      );
    }),
    collectiviteEnfants: computed(() => {
      const selectedCollectivite = store.selectedCollectivite();
      if (!selectedCollectivite?.collectivitesEnfant) {
        return [];
      }
      return selectedCollectivite?.collectivitesEnfant;
    }),
  })),
  withMethods((store) => ({
    setSelectedRole: (role: UserRole | null): void => {
      patchState(store, { selectedRole: role });
    },
    setIsRoleEditMode: (isRoleEditMode: boolean): void => {
      patchState(store, { isRoleEditMode: isRoleEditMode });
    },
    setSelectedUserId: (userId: string): void => {
      patchState(store, { selectedUserId: userId });
    },
  })),
  withMethods((store) => ({
    updateUserRole: async (): Promise<MutationResult<void> | null> => {
      const userId = store.selectedUserId();
      const role = store.selectedRole();

      if (!userId || !role || store.isCurrentUser()) {
        return null;
      }

      const result = await store._teamManagementStore.updateUserRole({ userId, role });
      if (result.status === 'success') {
        store.setIsRoleEditMode(false);
      }

      return result;
    },
    revoqueAccess: async (): Promise<MutationResult<void>> => {
      const opId = store.selectedOpId();
      const selectedUserId = store.selectedUserId();
      const selectedRole = store
        .selectedUser()
        ?.roles.find((role) => role.opId === opId)?.role;
      return store._teamManagementStore.revoqueAccess({
        userId: selectedUserId as string,
        role: selectedRole as UserRole,
        opId: opId as string,
      });
    },
  })),
);
