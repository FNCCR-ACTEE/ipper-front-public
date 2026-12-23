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
import { HttpLog, HttpLogsListParams } from './http-logs.models';
import { HttpLogsApiService } from './http-logs.api';

interface HttpLogsState {
  selectedHttpLogId: string | undefined;
  filters: HttpLogsListParams;
}

const initialState: HttpLogsState = {
  selectedHttpLogId: undefined,
  filters: { page: 1, page_size: 20 },
};

export const HttpLogsStore = signalStore(
  withState(initialState),
  withProps((store) => {
    const _httpLogsApiService = inject(HttpLogsApiService);
    const httpLogsResource = resource<HttpLog[], HttpLogsListParams>({
      params: () => store.filters(),
      loader: ({ params }) => _httpLogsApiService.getHttpLogs(params),
      defaultValue: [],
    });
    return { _httpLogsApiService, httpLogsResource };
  }),
  withEntityResources((store) => store.httpLogsResource),
  withComputed((store) => ({
    selectedHttpLog: computed(() => {
      const selectedId = store.selectedHttpLogId();
      if (selectedId) {
        return store.entityMap()[selectedId];
      }
      return null;
    }),
  })),
  withMethods((store) => ({
    setSelectedHttpLogId: (id: string | undefined): void => {
      patchState(store, { selectedHttpLogId: id });
    },

    updateFilters: (filters: Partial<HttpLogsListParams>): void => {
      patchState(store, (state) => ({ filters: { ...state.filters, ...filters } }));
    },

    resetFilters: (): void => {
      patchState(store, { filters: { page: 1, page_size: 20 } });
    },

    reload: (): void => {
      store.httpLogsResource.reload();
    },

    previewCleanup: async (retentionDays: number): Promise<number> => {
      return await store._httpLogsApiService.previewCleanup(retentionDays);
    },

    deleteOldHttpLogs: async (retentionDays: number): Promise<void> => {
      await store._httpLogsApiService.deleteHttpLogs(retentionDays);
      store.httpLogsResource.reload();
    },
  })),
);
