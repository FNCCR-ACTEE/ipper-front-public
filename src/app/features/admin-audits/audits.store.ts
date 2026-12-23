import { computed, inject } from '@angular/core';
import { ActivitiesStore } from '@domains/admin/activities/activities.store';
import { AuditType } from '@domains/admin/admin.models';
import { HttpLogsStore } from '@domains/admin/http-logs/http-logs.store';
import { SqlLogsStore } from '@domains/admin/sql-logs/sql-logs.store';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';

/**
 * Feature store for audits UI state
 * Wraps domain stores and adds UI-specific logic
 *
 * Reference: features/vehicules/vehicules.store.ts for wrapper pattern
 */

interface AuditsFeatureState {
  selectedAuditType: AuditType;
}

const initialState: AuditsFeatureState = {
  selectedAuditType: 'activities',
};

export const AuditsStore = signalStore(
  // ❌ NO providedIn: 'root' - this is a LOCAL feature wrapper
  withState(initialState),
  withProps(() => ({
    // Inject all 3 domain stores
    _activitiesStore: inject(ActivitiesStore),
    _httpLogsStore: inject(HttpLogsStore),
    _sqlLogsStore: inject(SqlLogsStore),
  })),

  withComputed((store) => ({
    /**
     * UI-specific: Tab configuration for navigation
     */
    tabOptions: computed(() => [
      {
        value: 'activities' as AuditType,
        label: 'Activités',
        icon: 'activity',
        count: store._activitiesStore.entities().length,
      },
      {
        value: 'http-logs' as AuditType,
        label: 'Logs HTTP',
        icon: 'http',
        count: store._httpLogsStore.entities().length,
      },
      {
        value: 'sql-logs' as AuditType,
        label: 'Logs SQL',
        icon: 'database',
        count: store._sqlLogsStore.entities().length,
      },
    ]),

    /**
     * UI-specific: Current entities based on selected type
     */
    currentEntities: computed(() => {
      const type = store.selectedAuditType();
      switch (type) {
        case 'activities':
          return store._activitiesStore.entities();
        case 'http-logs':
          return store._httpLogsStore.entities();
        case 'sql-logs':
          return store._sqlLogsStore.entities();
      }
    }),

    /**
     * UI-specific: Current loading state
     */
    currentIsLoading: computed(() => {
      const type = store.selectedAuditType();
      switch (type) {
        case 'activities':
          return store._activitiesStore.isLoading();
        case 'http-logs':
          return store._httpLogsStore.isLoading();
        case 'sql-logs':
          return store._sqlLogsStore.isLoading();
      }
    }),

    /**
     * UI-specific: Current error state
     */
    currentError: computed(() => {
      const type = store.selectedAuditType();
      switch (type) {
        case 'activities':
          return store._activitiesStore.error();
        case 'http-logs':
          return store._httpLogsStore.error();
        case 'sql-logs':
          return store._sqlLogsStore.error();
      }
    }),
  })),
  withComputed((store) => ({
    /**
     * UI-specific: Active tab index
     */
    activeTabIndex: computed(() => {
      const type = store.selectedAuditType();
      const options = store.tabOptions();
      return options.findIndex((opt) => opt.value === type);
    }),

    /**
     * UI-specific: Whether current list is empty
     */
    currentIsEmpty: computed(() => {
      return !store.currentIsLoading() && store.currentEntities().length === 0;
    }),

    /**
     * UI-specific: Whether current list has data
     */
    currentHasData: computed(() => {
      return store.currentEntities().length > 0;
    }),
  })),

  withMethods((store) => ({
    /**
     * Switches the selected audit type (UI action)
     */
    setAuditType(type: AuditType): void {
      patchState(store, { selectedAuditType: type });
    },

    /**
     * Switches to next audit type (UI helper)
     */
    nextAuditType(): void {
      const currentIndex = store.activeTabIndex();
      const tabs = store.tabOptions();
      const nextIndex = (currentIndex + 1) % tabs.length;
      patchState(store, { selectedAuditType: tabs[nextIndex].value });
    },

    /**
     * Switches to previous audit type (UI helper)
     */
    previousAuditType(): void {
      const currentIndex = store.activeTabIndex();
      const tabs = store.tabOptions();
      const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      patchState(store, { selectedAuditType: tabs[prevIndex].value });
    },
  })),
);
