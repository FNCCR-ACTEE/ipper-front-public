import { inject } from '@angular/core';
import { signalStore } from '@ngrx/signals';
import { AdminDemandesAccesApiService } from '@domains/admin/demandes-acces/demandes-acces.api';
import { demandeAccesListEvents } from '@domains/admin/demandes-acces/demandes-acces.events';
import { DemandeAcces } from '@domains/admin/demandes-acces/demandes-acces.models';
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
  demandeAccesToRow,
  withDemandesAjoutsList,
} from './demandes-ajouts-list.feature';

const PRIVES_FILTER_SORT_CONFIG: FilterSortConfig = {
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
      label: DEMANDE_AJOUT_COLUMNS.roles,
      fieldKey: 'roleLabel',
      type: FilterCategoryType.TEXT,
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.collectiviteRattachement,
      fieldKey: 'collectivite',
      type: FilterCategoryType.TEXT,
    },
    {
      label: DEMANDE_AJOUT_COLUMNS.email,
      fieldKey: 'email',
      type: FilterCategoryType.TEXT,
    },
  ],
};

export const DemandesAjoutsPrivesStore = signalStore(
  withDemandesAjoutsList<DemandeAcces>({
    tab: DEMANDES_AJOUTS_TABS.PRIVES,
    filterSortConfig: PRIVES_FILTER_SORT_CONFIG,
    createResource: () =>
      inject(AdminDemandesAccesApiService).createListResource('private'),
    toRow: demandeAccesToRow,
    reloadEvents: demandeAccesListEvents,
  }),
);
