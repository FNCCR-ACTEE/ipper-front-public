import { computed, inject, resource } from '@angular/core';
import { withEntityResources } from '@angular-architects/ngrx-toolkit';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { SqlLog, SqlLogsListParams } from './sql-logs.models';
import { SqlLogsApiService } from './sql-logs.api';

interface SqlLogsState {
  selectedSqlLogId: string | undefined;
  filters: SqlLogsListParams;
}

const initialState: SqlLogsState = {
  selectedSqlLogId: undefined,
  filters: { page: 1, page_size: 20 },
};

export const SqlLogsStore = signalStore(
  withState(initialState),
  withProps((store) => {
    const _sqlLogsApiService = inject(SqlLogsApiService);
    const sqlLogsResource = resource<SqlLog[], SqlLogsListParams>({
      params: () => store.filters(),
      loader: ({ params }) => _sqlLogsApiService.getSqlLogs(params),
      defaultValue: [],
    });
    return { _sqlLogsApiService, sqlLogsResource };
  }),
  withEntityResources((store) => store.sqlLogsResource),
  withComputed((store) => ({
    selectedSqlLog: computed(() => {
      const selectedId = store.selectedSqlLogId();
      if (selectedId) {
        return store.entityMap()[selectedId];
      }
      return null;
    }),
  })),
  withMethods((store) => ({
    setSelectedSqlLogId: (id: string | undefined): void => {
      patchState(store, { selectedSqlLogId: id });
    },

    updateFilters: (filters: Partial<SqlLogsListParams>): void => {
      patchState(store, (state) => ({ filters: { ...state.filters, ...filters } }));
    },

    resetFilters: (): void => {
      patchState(store, { filters: { page: 1, page_size: 20 } });
    },

    reload: (): void => {
      store.sqlLogsResource.reload();
    },

    previewCleanup: async (retentionDays: number): Promise<number> => {
      return await store._sqlLogsApiService.previewCleanup(retentionDays);
    },

    deleteOldSqlLogs: async (retentionDays: number): Promise<void> => {
      await store._sqlLogsApiService.deleteSqlLogs(retentionDays);
      store.sqlLogsResource.reload();
    },
  })),
);
