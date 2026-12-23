import { computed, inject } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { UserRole } from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';

import { TeamManagementApiService } from './team-management.api';
import { RevoqueAccessPayload } from './team-permission.model';

export const TeamManagementStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _api: inject(TeamManagementApiService),
    _opStore: inject(OpStore),
  })),
  withComputed((store) => ({
    members: computed(() =>
      store._api.teamMembersResource.hasValue()
        ? store._api.teamMembersResource.value()
        : [],
    ),
    membersLoading: computed(() => store._api.teamMembersResource.isLoading()),
    membersError: computed(() => store._api.teamMembersResource.error()),
    opTeam: computed(() =>
      store._api.opTeamResource.hasValue() ? store._api.opTeamResource.value() : null,
    ),
    opTeamError: computed(() => store._api.opTeamResource.error()),
  })),
  withMutations((store) => ({
    updateUserRole: httpMutation<{ userId: string; role: UserRole | string }, void>({
      request: ({ userId, role }) => {
        const selectedOpId = store._opStore.selectedOpId();
        if (!selectedOpId) {
          throw new Error('No OP selected');
        }

        if (store._api.teamMembersResource.hasValue()) {
          store._api.teamMembersResource.update((members) =>
            members.map((member) =>
              member.id === userId && member.roles[selectedOpId]
                ? {
                    ...member,
                    roles: {
                      ...member.roles,
                      [selectedOpId]: {
                        ...member.roles[selectedOpId],
                        role: role as UserRole,
                      },
                    },
                  }
                : member,
            ),
          );
        }

        return store._api.patchUserRoleForOp(userId, role);
      },
      onSuccess: () => {
        store._api.teamMembersResource.reload();
        store._api.opTeamResource.reload();
      },
      onError: () => {
        store._api.teamMembersResource.reload();
      },
    }),
    revoqueAccess: httpMutation<RevoqueAccessPayload, void>({
      request: (payload: RevoqueAccessPayload) => store._api.revoqueAccess(payload),
      onSuccess: () => {
        store._api.teamMembersResource.reload();
        store._api.opTeamResource.reload();
      },
    }),
  })),
);
