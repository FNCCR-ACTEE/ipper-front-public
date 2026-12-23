import { computed, inject } from '@angular/core';
import {
  SiteHistoryDayGroup,
  SiteHistoryPdlContext,
} from '@domains/sites/site-history.models';
import { groupSiteHistoryByDay } from '@domains/sites/site-history.utils';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';

interface SiteHistoryState {
  expandedDates: Record<string, boolean>;
}

const initialSiteHistoryState: SiteHistoryState = {
  expandedDates: {},
};

export const SiteHistoryStore = signalStore(
  withState(initialSiteHistoryState),
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _pdlsStore: inject(PdlsStore),
  })),
  withComputed((store) => ({
    pdlHistoryContext: computed<SiteHistoryPdlContext>(() => {
      const pdlsById = Object.fromEntries(
        store._pdlsStore.pdlListEntities().map((pdl) => [pdl.id, pdl]),
      );

      return {
        pdlsById,
        typeEnergies: store._pdlsStore.typeEnergieEntities(),
      };
    }),
    selectedSite: store._siteStore.selectedSite,
    activities: store._siteStore.siteHistoryActivities,
    isLoading: store._siteStore.siteHistoryIsLoading,
    error: store._siteStore.siteHistoryError,
    groupedActivities: computed<SiteHistoryDayGroup[]>(() =>
      groupSiteHistoryByDay(store._siteStore.siteHistoryActivities()),
    ),
    hasActivities: computed(() => {
      const activities = store._siteStore.siteHistoryActivities();
      return Array.isArray(activities) && activities.length > 0;
    }),
  })),
  withMethods((store) => ({
    isDateExpanded: (dateKey: string): boolean => {
      const expandedDates = store.expandedDates();
      return expandedDates[dateKey] ?? true;
    },
    toggleDateGroup: (dateKey: string): void => {
      const expandedDates = store.expandedDates();
      patchState(store, {
        expandedDates: {
          ...expandedDates,
          [dateKey]: !(expandedDates[dateKey] ?? true),
        },
      });
    },
  })),
);
