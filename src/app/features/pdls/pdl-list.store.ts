import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { buildSortedPdlDataTable, matchesPdlSearch } from '@domains/pdls/pdls.utils';
import type { PdlExportFilters } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { trackSearchNoResult } from '@core/analytics/track-search';
import type { FilterSelectOption } from '@shared/components/filter-select/filter-select.model';
import {
  FilterCategoryType,
  FilterCondition,
  FilterSortConfig,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { getSortTogglesActive, getSortValue } from '@shared/tools/filter-sort.utils';
import {
  ALL_PDLS_VIEW,
  PDL_FILTER_LABELS,
  TYPE_RATTACHEMENT_OPTIONS,
} from '@features/pdls/pdl-filters.models';
import {
  applyPdlFilters,
  buildEnergyFilterOptions,
  conditionsToPdlFilters,
} from '@features/pdls/pdl-filters.utils';
import { PDLS_VIEW_FILTERS_ENTITY } from '@domains/view-filters/view-filters.model';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { isViewFilterEntity } from '@domains/view-filters/view-filters.utils';
import { OpStore } from '@domains/op/op.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';

const initialSortingCondition: SortCondition = {
  id: 'simple',
  category: 'Dernière donnée',
  direction: SortDirection.ASC,
  order: 0,
};

export interface PdlListStoreState {
  searchQuery: string;
  sorts: SortCondition[];
  filterSortConfig: FilterSortConfig;
  filters: FilterCondition[];
}

const initialPdlListStoreState: PdlListStoreState = {
  searchQuery: '',
  sorts: [initialSortingCondition],
  filterSortConfig: {
    columns: [
      {
        label: PDL_FILTER_LABELS.TYPE_ENERGIE,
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
        label: 'Identifiant interne',
        fieldKey: 'customIdentifier',
        type: FilterCategoryType.TEXT,
      },
      {
        label: PDL_FILTER_LABELS.TYPE_RATTACHEMENT,
        fieldKey: 'typeRattachementLabel',
        type: FilterCategoryType.SELECT,
      },
      {
        label: 'Rattachement',
        fieldKey: 'rattachementLabel',
        type: FilterCategoryType.SELECT,
      },
      {
        label: 'Dernière donnée',
        fieldKey: 'lastDataUpdate',
        type: FilterCategoryType.TEXT,
      },
    ],
  },
  filters: [],
};

export const PdlListStore = signalStore(
  withState(initialPdlListStoreState),
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
    _pdlsStore: inject(PdlsStore),
    _viewFiltersStore: inject(ViewFiltersStore),
  })),
  withComputed((store) => ({
    selectedPdlId: store._pdlsStore.selectedPdlId,
    canRead: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.READ,
        opId,
      );
    }),
    canWrite: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
    activeFilters: computed(() => conditionsToPdlFilters(store.filters())),
    exportLoading: store._pdlsStore.exportLoading,
    typeRattachementOptions: computed(() => TYPE_RATTACHEMENT_OPTIONS),
  })),
  withComputed((store) => ({
    typeEnergiesValue: computed(() => store._pdlsStore.typeEnergiesValue()),
    pdlListResourceIsLoading: computed(() => store._pdlsStore.pdlListIsLoading()),
    /** Nombre de PDL de l'OP sélectionnée, avant recherche et filtres. */
    inventoryLength: computed(() => store._pdlsStore.pdlListEntities().length),
    energyOptions: computed(() =>
      buildEnergyFilterOptions(
        store._pdlsStore.pdlListEntities(),
        store._pdlsStore.typeEnergiesValue() ?? [],
        store.activeFilters().typeEnergie,
      ),
    ),
    hasActiveFilters: computed(() => store.filters().length > 0),
    isViewFiltersLoading: store._viewFiltersStore.isLoading,
    viewFilters: computed(() =>
      store._viewFiltersStore
        .entities()
        .filter((view) => isViewFilterEntity(view, PDLS_VIEW_FILTERS_ENTITY)),
    ),
    sortValue: computed(() => {
      const sortConditions = store.sorts();
      return getSortValue(sortConditions);
    }),
    sortTogglesActive: computed(() => {
      const sortConditions = store.sorts();
      return getSortTogglesActive(sortConditions);
    }),
    pdlDataTable: computed(() =>
      buildSortedPdlDataTable(
        store._pdlsStore.pdlListEntities(),
        store._pdlsStore.typeEnergiesValue(),
        store.sorts(),
        store.filterSortConfig(),
      ),
    ),
  })),
  withComputed((store) => ({
    pdlLength: computed(() => store.pdlDataTable().length),
    displayedViewFilters: computed(() =>
      store.viewFilters().filter(({ isHidden }) => !isHidden),
    ),
    filteredPdlList: computed(() =>
      applyPdlFilters(store.pdlDataTable(), store.activeFilters()).filter((pdl) =>
        matchesPdlSearch(pdl, store.searchQuery()),
      ),
    ),
    exportFilters: computed<PdlExportFilters>(() => ({
      ...store.activeFilters(),
      search: store.searchQuery().trim(),
    })),
  })),
  withMethods((store) => ({
    countPdlsMatchingFilters: (conditions: FilterCondition[]): number =>
      applyPdlFilters(store.pdlDataTable(), conditionsToPdlFilters(conditions)).length,
  })),
  withComputed((store) => ({
    pdlListLength: computed(() => store.filteredPdlList().length),
    viewOptions: computed<FilterSelectOption[]>(() => [
      { ...ALL_PDLS_VIEW, count: store.pdlLength() },
      ...store.displayedViewFilters().map((view) => ({
        value: view.id,
        label: view.name,
        count: store.countPdlsMatchingFilters(view.filters?.filters ?? []),
      })),
    ]),
  })),
  withMethods((store) => ({
    setFilterConditions: (filters: FilterCondition[]): void => {
      patchState(store, { filters });
    },
    setSortConditions: (sorts: SortCondition[]): void => {
      patchState(store, { sorts });
    },
    setSearchQuery: (query: string): void => {
      patchState(store, { searchQuery: query });
    },
    setSelectedPdl: (pdlId: string | null): void => {
      store._pdlsStore.setSelectedPdl(pdlId);
    },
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
  withHooks({
    onInit(store) {
      trackSearchNoResult({
        module: 'energiesPdl',
        query: store.searchQuery,
        resultCount: computed(() => store.filteredPdlList().length),
        isLoading: store.pdlListResourceIsLoading,
      });
    },
  }),
);
