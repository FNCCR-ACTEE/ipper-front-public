import { computed, inject } from '@angular/core';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { TeamManagementStore } from '@domains/team-management/team-management.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import {
  administratorNames,
  organismeTypeLabel,
  teamSummary,
  toTeamMemberAvatar,
} from './mon-organisme.utils';

export const MonOrganismeStore = signalStore(
  withProps(() => ({
    _opStore: inject(OpStore),
    _teamStore: inject(TeamManagementStore),
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    organismeName: computed(() => store._opStore.selectedOpData()?.nom ?? ''),
    organismeInitials: store._opStore.selectedOpAcronym,
    organismeColor: store._opStore.selectedOpColor,
    organismeType: computed(() => organismeTypeLabel(store._opStore.selectedOpData())),
    siren: store._opStore.selectedOpId,
    team: store._teamStore.opTeam,
    teamLoadFailed: computed(() => store._teamStore.opTeamError() !== undefined),
    canManageTeam: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.GESTION_EQUIPE,
        PERMISSION_ACTION.READ,
        store._opStore.selectedOpId(),
      ),
    ),
  })),
  withComputed((store) => ({
    hasTeam: computed(() => store.team() !== null),
    administratorsTitle: computed(() => {
      const team = store.team();
      return team ? `Administrateur(s) (${team.adminCount})` : 'Administrateur(s)';
    }),
    administratorNames: computed(() => administratorNames(store.team()?.items ?? [])),
    hasNoAdministrator: computed(() => store.team()?.adminCount === 0),
    teamMembers: computed(() => store.team()?.items.map(toTeamMemberAvatar) ?? []),
    teamSummary: computed(() => {
      const team = store.team();
      return team ? teamSummary(team.total, team.adminCount) : '';
    }),
  })),
);
