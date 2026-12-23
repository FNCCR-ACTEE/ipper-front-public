import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { getSortTogglesActive, getSortValue } from '@shared/tools/filter-sort.utils';
import { SortCondition, SortDirection } from '@shared/types/filter-sort.types';
import { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { ClesApiStore } from '@domains/admin/cles-api/cles-api.store';
import { ApiKeyRow } from './cles-api.model';
import { selectApiKeyRows } from './cles-api.utils';

interface ClesApiInternesState {
  searchQuery: string;
  activeOnly: boolean;
  sorts: SortCondition[];
}

const initialState: ClesApiInternesState = {
  searchQuery: '',
  activeOnly: false,
  sorts: [],
};

export const ClesApiInternesStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _clesApiStore: inject(ClesApiStore),
  })),
  withComputed((store) => ({
    isLoading: store._clesApiStore.isLoading,
    error: store._clesApiStore.error,
    hasKeys: computed(() => store._clesApiStore.internalKeys().length > 0),
    rows: computed(() =>
      selectApiKeyRows(
        store._clesApiStore.internalKeys(),
        store.searchQuery(),
        store.activeOnly(),
        store.sorts(),
      ),
    ),
    sortValue: computed(() => getSortValue(store.sorts())),
    sortCount: computed(() => store.sorts().length),
    sortTogglesActive: computed(() => getSortTogglesActive(store.sorts())),
    filterCount: computed(() => (store.activeOnly() ? 1 : 0)),
  })),
  withComputed((store) => ({
    resultsCount: computed(() => store.rows().length),
    dataTable: computed<ActeeDataTableDataConfiguration<ApiKeyRow>[]>(() =>
      store.rows().map((row) => ({ id: row.id, data: row })),
    ),
  })),
  withMethods((store) => ({
    setSearchQuery(query: string): void {
      patchState(store, { searchQuery: query });
    },
    setActiveOnly(activeOnly: boolean): void {
      patchState(store, { activeOnly });
    },
    setSimpleSorting(condition: { active: string; direction: SortDirection }): void {
      patchState(store, {
        sorts: [
          {
            id: 'simple',
            category: condition.active,
            direction: condition.direction,
            order: 0,
          },
        ],
      });
    },
    clearSorting(): void {
      patchState(store, { sorts: [] });
    },
  })),
);
