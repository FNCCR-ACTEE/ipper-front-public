import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { buildSortedPdlDataTable } from '@domains/pdls/pdls.utils';
import { ENERGIE_CATEGORY } from '@domains/pdls/models/pdl-type-energie.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  FilterCategoryType,
  FilterSortConfig,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { getSortTogglesActive, getSortValue } from '@shared/tools/filter-sort.utils';

const initialSortingCondition: SortCondition = {
  id: 'simple',
  category: 'Dernière donnée',
  direction: SortDirection.ASC,
  order: 0,
};

export interface ConsentementsPdlTableStoreState {
  sorts: SortCondition[];
  filterSortConfig: FilterSortConfig;
}

const initialConsentementsPdlTableStoreState: ConsentementsPdlTableStoreState = {
  sorts: [initialSortingCondition],
  filterSortConfig: {
    columns: [
      {
        label: "Type d'énergie",
        fieldKey: 'energieLabel',
        type: FilterCategoryType.TEXT,
      },
      {
        label: 'Identifiant PDL',
        fieldKey: 'pdlIdentifier',
        type: FilterCategoryType.TEXT,
        options: [],
      },
      {
        label: 'Site rattaché et répartition',
        fieldKey: 'siteNameList',
        type: FilterCategoryType.SELECT,
      },
    ],
  },
};

export const ConsentementsPdlTableStore = signalStore(
  withState(initialConsentementsPdlTableStoreState),
  withProps(() => ({
    _pdlsStore: inject(PdlsStore),
  })),
  withComputed((store) => ({
    pdlListResourceIsLoading: computed(() => store._pdlsStore.pdlListIsLoading()),
    sortValue: computed(() => getSortValue(store.sorts())),
    sortTogglesActive: computed(() => getSortTogglesActive(store.sorts())),
    pdlDataTable: computed(() => {
      const eligiblePdls = store._pdlsStore
        .pdlListEntities()
        ?.filter(
          (pdl) => pdl.typeEnergie === ENERGIE_CATEGORY.ELECTRICITE && pdl.estCommunicant,
        );

      return buildSortedPdlDataTable(
        eligiblePdls,
        store._pdlsStore.typeEnergiesValue(),
        store.sorts(),
        store.filterSortConfig(),
      );
    }),
  })),
  withComputed((store) => ({
    filteredPdlList: store.pdlDataTable,
    pdlLength: computed(() => store.pdlDataTable().length),
  })),
  withMethods((store) => ({
    setSorting: (simpleSortCondition: {
      active: string;
      direction: SortDirection;
    }): void => {
      patchState(store, {
        sorts: [
          {
            id: 'simple',
            category: simpleSortCondition.active,
            direction: simpleSortCondition.direction,
            order: 0,
          },
        ],
      });
    },
    deleteSorting: (): void => {
      patchState(store, { sorts: [initialSortingCondition] });
    },
  })),
);
