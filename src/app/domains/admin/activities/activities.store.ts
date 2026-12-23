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
import { ActivitiesListParams, AuditActivity } from './activities.models';
import { ActivitiesApiService } from './activities.api';

interface ActivitiesState {
  selectedActivityId: string | undefined;
  filters: ActivitiesListParams;
}

const initialState: ActivitiesState = {
  selectedActivityId: undefined,
  filters: { page: 1, page_size: 20 },
};

export const ActivitiesStore = signalStore(
  withState(initialState),
  withProps((store) => {
    const _activitiesApiService = inject(ActivitiesApiService);
    const _activitiesResource = resource<AuditActivity[], ActivitiesListParams>({
      params: () => store.filters(),
      loader: ({ params }) => _activitiesApiService.getActivities(params),
      defaultValue: [],
    });
    return { _activitiesApiService, _activitiesResource };
  }),
  withEntityResources((store) => store._activitiesResource),
  withComputed((store) => ({
    selectedActivity: computed(() => {
      const selectedId = store.selectedActivityId();
      if (selectedId) {
        return store.entityMap()[selectedId];
      }
      return null;
    }),
  })),
  withMethods((store) => ({
    setSelectedActivityId: (id: string | undefined): void => {
      patchState(store, { selectedActivityId: id });
    },

    updateFilters: (filters: Partial<ActivitiesListParams>): void => {
      patchState(store, (state) => ({ filters: { ...state.filters, ...filters } }));
    },

    resetFilters: (): void => {
      patchState(store, { filters: { page: 1, page_size: 20 } });
    },

    reload: (): void => {
      store._activitiesResource.reload();
    },
  })),
);
