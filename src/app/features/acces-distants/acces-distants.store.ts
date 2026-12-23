import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AccesDistantsStore } from '@domains/acces-distants/acces-distants.store';
import { getSortTogglesActive, getSortValue } from '@shared/tools/filter-sort.utils';
import { SortCondition, SortDirection } from '@shared/types/filter-sort.types';
import { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { ACCES_DISTANTS_COLUMNS, CreatedKeyNotice } from './acces-distants.model';
import { OpApiKeyRow } from './acces-distants.model';
import { sortOpApiKeys } from './acces-distants.utils';

interface AccesDistantsListState {
  sorts: SortCondition[];
  createdNotice: CreatedKeyNotice | null;
}

const initialState: AccesDistantsListState = {
  sorts: [
    {
      id: 'simple',
      category: ACCES_DISTANTS_COLUMNS.createdAt,
      direction: SortDirection.DESC,
      order: 0,
    },
  ],
  createdNotice: null,
};

export const AccesDistantsListStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _accesDistantsStore: inject(AccesDistantsStore),
  })),
  withComputed((store) => ({
    isLoading: store._accesDistantsStore.isLoading,
    error: store._accesDistantsStore.error,
    activeCount: store._accesDistantsStore.activeCount,
    rows: computed(() => sortOpApiKeys(store._accesDistantsStore.keys(), store.sorts())),
    sortValue: computed(() => getSortValue(store.sorts())),
    sortTogglesActive: computed(() => getSortTogglesActive(store.sorts())),
  })),
  withComputed((store) => ({
    dataTable: computed<ActeeDataTableDataConfiguration<OpApiKeyRow>[]>(() =>
      store.rows().map((row) => ({ id: row.id, data: row })),
    ),
  })),
  withMethods((store) => ({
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
    noticeCreatedKey(notice: CreatedKeyNotice): void {
      patchState(store, { createdNotice: notice });
    },
    dismissCreatedKey(): void {
      patchState(store, { createdNotice: null });
    },
  })),
);
