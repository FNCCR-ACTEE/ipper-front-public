import { computed, inject, resource } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';

import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
  RoleChoice,
  User,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  ACTIVATE_WITHOUT_OP_MESSAGE,
  NO_PERMISSION_MESSAGE,
} from '@shared/constants/permission-messages.constants';
import { OP, TypeOP } from '@domains/op/op.models';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { OpStore } from '@domains/op/op.store';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import {
  CollectiviteEnfant,
  TeamPermissionRow,
  UserDetailView,
  UserRoleOption,
} from '@shared/models/user-details.model';
import {
  isAdminRole,
  mapAdminUserToUser,
  toPermissionRows,
  toRoleOption,
} from '@domains/team-management/team-management.utils';
import { OrganismePublicTreeNode } from '@domains/admin/utilisateurs/utilisateurs.models';
import { userRoleEvents } from '@domains/admin/utilisateurs/utilisateurs.events';
import { on, withEvents } from '@shared/storeFeatures/with-events';

import { isGlobalRole, UserRole } from '@domains/authentication/authentication.models';

type UserActionMode = 'view' | 'edit' | 'add';

interface AdminUserDetailsState {
  selectedUserId: string | undefined;
  userActionMode: UserActionMode;
  draftRolesByOpId: Record<string, UserRole>;
}

const initialState: AdminUserDetailsState = {
  selectedUserId: undefined,
  userActionMode: 'view',
  draftRolesByOpId: {},
};

function flattenInheritedDescendants(
  nodes: OrganismePublicTreeNode[],
): CollectiviteEnfant[] {
  return nodes
    .filter((node) => node.isInherited)
    .flatMap((node) => [
      { name: node.nom, siren: node.id },
      ...flattenInheritedDescendants(node.children ?? []),
    ]);
}

export const AdminUserDetailsStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _utilisateurStore: inject(UtilisateurStore),
    _opStore: inject(OpStore),
    _userPermissionsStore: inject(UserPermissionsStore),
    _authStore: inject(AuthenticationStore),
  })),
  withProps((store) => ({
    _userRolesTreeResource: resource({
      params: () => store.selectedUserId() ?? undefined,
      loader: ({ params }) => store._utilisateurStore.getUserRolesTree(params),
      defaultValue: { userId: '', organismes: [] },
    }),
    _selectedAdminUser: computed(() => {
      const id = store.selectedUserId();
      return id ? store._utilisateurStore.entities().find((u) => u.id === id) : undefined;
    }),
  })),
  withComputed((store) => ({
    childrenByOpId: computed((): Record<string, CollectiviteEnfant[]> => {
      const map: Record<string, CollectiviteEnfant[]> = {};
      const rolesTreeResource = store._userRolesTreeResource;
      const organismes = rolesTreeResource.hasValue()
        ? rolesTreeResource.value().organismes
        : [];
      for (const root of organismes) {
        map[root.id] = flattenInheritedDescendants(root.children);
      }
      return map;
    }),
  })),
  withComputed((store) => ({
    selectedOpId: computed(() => store._opStore.selectedOpId()),
    selectedUser: computed((): User | null => {
      const adminUser = store._selectedAdminUser();
      return adminUser ? mapAdminUserToUser(adminUser) : null;
    }),
    selectedUserNombreConnexions: computed(
      () => store._selectedAdminUser()?.nombreConnexions ?? 0,
    ),
    roleOptions: computed((): UserRoleOption[] =>
      store._userPermissionsStore
        .getRoles()
        // OP-scoped assignment: exclude global roles (ipper_admin, ipper_editor)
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
      const opId = store._opStore.selectedOpId() ?? '';
      return member.roles.find((memberRole) => memberRole.opId === opId)?.role ?? null;
    }),
  })),
  withComputed((store) => ({
    isAdminRole: computed(() => {
      const member = store.selectedUser();
      if (!member) {
        return false;
      }
      return member.roles.some((memberRole) => isAdminRole(memberRole.role));
    }),
  })),
  withComputed((store) => ({
    selectedUserDetail: computed((): UserDetailView | null => {
      const member = store.selectedUser();
      if (!member) {
        return null;
      }

      const collectivites = member.roles
        .filter((role) => role.opDetail !== null)
        .map((role) => {
          const opId = role.opDetail?.id ?? '';
          return {
            id: opId,
            nom: role.opDetail?.nom ?? '',
            typeOp: role.opDetail?.typeOp ?? TypeOP.COMMUNE,
            siren: opId,
            currentRole: role.role,
            displayRoleLabel: getUserRoleDisplayLabel(role.role),
            isAdminRole: isAdminRole(role.role),
            permissionRows: toPermissionRows(
              role.role,
              store._userPermissionsStore.matrix().roles,
              store._userPermissionsStore.matrix().modules,
            ),
            collectivitesEnfant: store.childrenByOpId()[opId] ?? [],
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
    }),
  })),
  withComputed((store) => ({
    userInitials: computed(() => {
      const user = store.selectedUser();
      if (!user) {
        return '';
      }
      return `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
    }),
  })),
  withComputed((store) => ({
    isEditing: computed(() => store.userActionMode() === 'edit'),
    isAdding: computed(() => store.userActionMode() === 'add'),
    isViewing: computed(() => store.userActionMode() === 'view'),
  })),
  withComputed((store) => ({
    canEditUserRoles: store.isViewing,
    canDeleteUserRoles: computed(() => {
      const userCollectiviteLength =
        store.selectedUserDetail()?.collectivites?.length || 0;
      return store.isViewing() && userCollectiviteLength > 1;
    }),
    canSaveRoles: computed(() => {
      const user = store.selectedUserDetail();
      if (!user || !store.isEditing()) {
        return false;
      }
      const draft = store.draftRolesByOpId();
      return user.collectivites.every((c) => Boolean(draft[c.id] ?? c.currentRole));
    }),
    hasCollectivites: computed(() => {
      const selectedUserDetail = store.selectedUserDetail();
      if (selectedUserDetail) {
        return selectedUserDetail.collectivites.length > 0;
      }
      return false;
    }),
    isPending: computed(() => store.selectedUser()?.isPending === true),
    hasAcceptedCgu: computed(() => {
      const id = store.selectedUserId();
      const adminUser = store._utilisateurStore.entities().find((u) => u.id === id);
      return Boolean(adminUser?.cguAcceptedAt);
    }),
  })),
  withComputed((store) => ({
    activateDisabledReason: computed((): string | null => {
      const canWriteAdministration = store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.WRITE,
        null,
      );
      if (!canWriteAdministration) {
        return NO_PERMISSION_MESSAGE;
      }
      if (!store.hasCollectivites()) {
        return ACTIVATE_WITHOUT_OP_MESSAGE;
      }
      return null;
    }),
  })),
  withComputed((store) => ({
    canActivate: computed(() => store.activateDisabledReason() === null),
  })),
  withMethods((store) => ({
    setSelectedUserId: (userId: string): void => {
      patchState(store, {
        selectedUserId: userId,
        userActionMode: 'view',
        draftRolesByOpId: {},
      });
    },
    beginRoleEdit: (): void => {
      const user = store.selectedUserDetail();
      if (!user) {
        return;
      }
      const draft: Record<string, UserRole> = {};
      for (const collectivite of user.collectivites) {
        if (collectivite.currentRole) {
          draft[collectivite.id] = collectivite.currentRole;
        }
      }
      patchState(store, { userActionMode: 'edit', draftRolesByOpId: draft });
    },
    cancelRoleAction: (): void => {
      patchState(store, { userActionMode: 'view', draftRolesByOpId: {} });
    },
    beginRoleAdd: (): void => {
      if (!store.selectedUserDetail()) {
        return;
      }
      patchState(store, { userActionMode: 'add' });
    },
    organismeAlreadyAttached: (opId: string): boolean =>
      store.selectedUserDetail()?.collectivites.some((c) => c.id === opId) ?? false,
    setDraftRoleForCollectivite: (opId: string, role: UserRole): void => {
      patchState(store, {
        draftRolesByOpId: { ...store.draftRolesByOpId(), [opId]: role },
      });
    },
    saveRolesBatch: async () => {
      const detail = store.selectedUserDetail();
      const member = store.selectedUser();

      if (!detail || !member) {
        return undefined;
      }

      const draftRoles = store.draftRolesByOpId();
      const changedRoles = detail.collectivites
        .filter((collectivite) => {
          const draftRole = draftRoles[collectivite.id];
          return draftRole && draftRole !== collectivite.currentRole;
        })
        .map((collectivite) => ({
          opId: collectivite.id,
          role: draftRoles[collectivite.id],
        }));

      if (changedRoles.length === 0) {
        patchState(store, { userActionMode: 'view', draftRolesByOpId: {} });
        return { status: 'success' as const };
      }

      patchState(store, { userActionMode: 'view', draftRolesByOpId: {} });
      const result = await store._utilisateurStore.updateUserRoles({
        userId: member.id,
        roles: changedRoles,
      });

      return result;
    },
    getPermissionRows: (opId: string): TeamPermissionRow[] => {
      if (store.draftRolesByOpId()[opId]) {
        return toPermissionRows(
          store.draftRolesByOpId()[opId],
          store._userPermissionsStore.matrix().roles,
          store._userPermissionsStore.matrix().modules,
        );
      }

      const user = store.selectedUserDetail();

      if (user) {
        const collectivite = user.collectivites.find((c) => c.id === opId);

        if (collectivite) {
          return collectivite.permissionRows;
        }
      }

      return [];
    },
    activateSelectedUser: () => {
      const userId = store.selectedUserId();
      if (!userId) {
        return;
      }

      return store._utilisateurStore.activate(userId);
    },
    deleteSelectedUser: () => {
      const userId = store.selectedUserId();
      if (!userId) {
        return;
      }

      return store._utilisateurStore.delete(userId);
    },
    deleteSelectedUserRole: (role: RoleChoice) => {
      const userId = store.selectedUserId();
      if (!userId) {
        return;
      }

      return store._utilisateurStore.deleteUserRole({ userId, role });
    },
    addSelectedUserRole: (
      organisme: OP,
      role: UserRole,
      cascadeToDescendants: boolean,
    ) => {
      const userId = store.selectedUserId();
      if (!userId) {
        return;
      }

      return store._utilisateurStore.addUserRole({
        userId,
        organisme,
        role,
        cascadeToDescendants,
      });
    },
  })),
  withEvents((store) => [
    on(userRoleEvents.updated, () => store._userRolesTreeResource.reload()),
  ]),
);
