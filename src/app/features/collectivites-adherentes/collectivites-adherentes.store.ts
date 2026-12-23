import { computed, inject } from '@angular/core';
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { OpStore } from '@domains/op/op.store';
import { TeamManagementStore } from '@domains/team-management/team-management.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { personFullName } from '@shared/tools/person.utils';
import { formatShortDate } from '@shared/tools/tools';
import {
  isDeclaredScenario,
  isUndeclaredScenario,
  resolveScenario,
  ScenarioCollectivitesAdherentes,
} from './collectivites-adherentes.scenario';
import { sortCollectivites } from './collectivites-adherentes.utils';

export const CollectivitesAdherentesStore = signalStore(
  withProps(() => ({
    _declarationsStore: inject(DeclarationsPerimetreStore),
    _opStore: inject(OpStore),
    _teamStore: inject(TeamManagementStore),
    _adminPropositionsStore: inject(AdminPropositionsStore),
  })),
  withComputed((store) => ({
    scenario: computed(() => resolveScenario(store._declarationsStore.statut())),
  })),
  withComputed((store) => ({
    isUndeclared: computed(() => isUndeclaredScenario(store.scenario())),
    isDeclared: computed(() => isDeclaredScenario(store.scenario())),
    canEditList: computed(
      () => store.scenario() === ScenarioCollectivitesAdherentes.DECLARED_ADMIN,
    ),
    collectivites: computed(() =>
      sortCollectivites(store._declarationsStore.statut()?.collectivites ?? []),
    ),
    lastUpdateDate: computed(() =>
      formatShortDate(store._declarationsStore.statut()?.majLe),
    ),
    lastUpdateAuthor: computed(() =>
      personFullName(store._declarationsStore.statut()?.majPar),
    ),
    organisme: computed(() => store._opStore.selectedOpData()?.nom || 'votre organisme'),
    adminCount: computed(
      () => store._declarationsStore.statut()?.administrateurs.length ?? 0,
    ),
    otherUsersCount: computed(() => Math.max(store._teamStore.members().length - 1, 0)),
    collectivitesCount: computed(
      () => store._declarationsStore.statut()?.collectivites?.length ?? 0,
    ),
    invitations: store._adminPropositionsStore.propositions,
    isNotifying: store._declarationsStore.notifyAdminsIsPending,
  })),
);
