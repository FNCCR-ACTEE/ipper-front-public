import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { inject } from '@angular/core';
import { signalStore, withMethods, withProps } from '@ngrx/signals';
import { AdminDemandesAjoutApiService } from '@domains/admin/demandes-ajout/demandes-ajout.api';
import { demandeAjoutListEvents } from '@domains/admin/demandes-ajout/demandes-ajout.events';
import {
  DEMANDE_CREATION_OP_STATUT,
  DemandeCreationOp,
  DemandeCreationOpStatut,
} from '@domains/admin/demandes-ajout/demandes-ajout.models';
import { AdminDemandesAjoutStore } from '@domains/admin/demandes-ajout/demandes-ajout.store';
import { TypeOP } from '@domains/op/op.models';
import {
  FilterCategoryType,
  FilterSortConfig,
  StatusFilterRelation,
} from '@shared/types/filter-sort.types';
import {
  DEMANDE_AJOUT_COLUMNS,
  DEMANDE_STATUT_OPTIONS,
  DEMANDES_AJOUTS_TABS,
} from './demandes-ajouts.model';
import {
  demandeCreationOpToRow,
  withDemandesAjoutsList,
} from './demandes-ajouts-list.feature';

type DemandeDecisionResult = 'success' | 'error' | 'ignored';

const PUBLICS_FILTER_SORT_CONFIG: FilterSortConfig = {
  columns: [
    {
      label: DEMANDE_AJOUT_COLUMNS.date,
      fieldKey: 'requestedAt',
      type: FilterCategoryType.DATE,
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.name,
      fieldKey: 'fullName',
      type: FilterCategoryType.TEXT,
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.statut,
      fieldKey: 'statut',
      type: FilterCategoryType.STATUS,
      options: DEMANDE_STATUT_OPTIONS.map((option) => ({
        label: option.label,
        value: option.value,
        iconName: option.iconName,
      })),
      defaultRelation: StatusFilterRelation.IS_ONE_OF,
      multiSelectInput: 'checkboxDropover',
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.collectivite,
      fieldKey: 'collectivite',
      type: FilterCategoryType.TEXT,
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.siren,
      fieldKey: 'siren',
      type: FilterCategoryType.TEXT,
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.email,
      fieldKey: 'email',
      type: FilterCategoryType.TEXT,
    },
  ],
};

export const DemandesAjoutsPublicsStore = signalStore(
  withDemandesAjoutsList<DemandeCreationOp>({
    tab: DEMANDES_AJOUTS_TABS.PUBLICS,
    filterSortConfig: PUBLICS_FILTER_SORT_CONFIG,
    createResource: () => inject(AdminDemandesAjoutApiService).createListResource(),
    toRow: demandeCreationOpToRow,
    reloadEvents: demandeAjoutListEvents,
  }),
  withProps(() => ({
    _demandesAjoutStore: inject(AdminDemandesAjoutStore),
  })),
  withMethods((store) => {
    const isPending = (demandeId: string): boolean =>
      store._demandesResource.hasValue() &&
      store._demandesResource
        .value()
        .some(
          (demande) =>
            demande.id === demandeId &&
            demande.status === DEMANDE_CREATION_OP_STATUT.PENDING,
        );

    const setStatus = (demandeId: string, status: DemandeCreationOpStatut): void =>
      store._demandesResource.value.update((demandes) =>
        demandes.map((demande) =>
          demande.id === demandeId ? { ...demande, status } : demande,
        ),
      );

    const applyDecision = async (
      demandeId: string,
      status: DemandeCreationOpStatut,
      mutation: (demandeId: string) => Promise<MutationResult<void>>,
    ): Promise<DemandeDecisionResult> => {
      if (!isPending(demandeId)) {
        return 'ignored';
      }

      setStatus(demandeId, status);
      const result = await mutation(demandeId);
      return result.status === 'success' ? 'success' : 'error';
    };

    return {
      acceptDemande: (demandeId: string): Promise<DemandeDecisionResult> =>
        applyDecision(demandeId, DEMANDE_CREATION_OP_STATUT.ACCEPTED, (id) =>
          store._demandesAjoutStore.accept({ demandeId: id, typeOp: TypeOP.AUTRE }),
        ),
      refuseDemande: (demandeId: string): Promise<DemandeDecisionResult> =>
        applyDecision(
          demandeId,
          DEMANDE_CREATION_OP_STATUT.REFUSED,
          store._demandesAjoutStore.refuse,
        ),
    };
  }),
);
