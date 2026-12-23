import { computed, inject } from '@angular/core';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import { User, USER_ROLE } from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';
import { TeamManagementStore } from '@domains/team-management/team-management.store';
import {
  getUserRoleForOp,
  mapAdminUserToUser,
} from '@domains/team-management/team-management.utils';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';

export const TeamManagementListStore = signalStore(
  withProps(() => ({
    _teamManagementStore: inject(TeamManagementStore),
    _opStore: inject(OpStore),
  })),
  withComputed((store) => ({
    filteredMembers: computed(() =>
      store._teamManagementStore.members().map((rawUser) => {
        const user = mapAdminUserToUser(rawUser);
        const roleForSelectedOp = getUserRoleForOp(user, store._opStore.selectedOpId());
        return {
          ...user,
          roleLabel: getUserRoleDisplayLabel(roleForSelectedOp),
        };
      }),
    ),
  })),
  withMethods((store) => ({
    roleForSelectedOp: (member: User) => {
      return (
        member.roles.find((role) => role.opId === store._opStore.selectedOpId())?.role ??
        null
      );
    },
    cardLinkLabel: (member: User) => {
      return `Consulter ${member.nom} ${member.prenom}`;
    },
  })),
  withMethods((store) => ({
    isAdmin: (member: User) => {
      if (member.roles.length > 1) {
        return store.roleForSelectedOp(member) === USER_ROLE.ADMIN;
      }

      return member.roles[0].role === USER_ROLE.ADMIN;
    },
  })),
  withMethods((store) => ({
    badgeColor: (member: User) => {
      return store.isAdmin(member)
        ? 'var(--other-coral-alpha-60)'
        : 'var(--other-lavender-alpha-60)';
    },
    iconColor: (member: User) => {
      return store.isAdmin(member)
        ? 'var(--other-coral-alpha-60)'
        : 'var(--other-lavender)';
    },
    getIconName: (member: User) => {
      return store.isAdmin(member) ? 'admin' : 'account';
    },
    roleLabel: (member: User) => {
      if (member.roles.length > 1) {
        return getUserRoleDisplayLabel(
          member.roles.find((role) => role.opId === store._opStore.selectedOpId())
            ?.role ?? null,
        );
      }

      return getUserRoleDisplayLabel(member.roles[0].role);
    },
  })),
);
