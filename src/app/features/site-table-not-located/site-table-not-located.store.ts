import { computed, inject } from '@angular/core';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SiteStore } from '@domains/sites/sites.store';
import { trackSearchNoResult } from '@core/analytics/track-search';
import {
  buildBatimentRowsBySiteId,
  createInitialSiteTableState,
  filterMappedSitesBySearch,
  initialSortingCondition,
  mapSitesToTableRows,
  filterSortColumnsToTableHeaders,
} from '@domains/sites/site-table.utils';
import {
  signalStore,
  withHooks,
  withProps,
  withComputed,
  withState,
  withMethods,
  patchState,
} from '@ngrx/signals';
import {
  applySorts,
  getSortTogglesActive,
  getSortValue,
} from '@shared/tools/filter-sort.utils';
import { Tools } from '@shared/tools/tools';
import {
  FilterCondition,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  applySitesFilters,
  buildSitesFilterEnrichment,
  conditionsToMapFilters,
  countActiveMapFilterCategories,
} from '@features/sites-filters/sites-filters.utils';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';

import { FilterCategoryType } from '@shared/types/filter-sort.types';

const columns = [
  {
    label: 'Vérifié',
    fieldKey: 'verified',
    type: FilterCategoryType.SELECT,
  },
  { label: 'Sites', fieldKey: 'nom', type: FilterCategoryType.TEXT },
  {
    label: 'Commune',
    fieldKey: 'commune',
    type: FilterCategoryType.SELECT,
  },
  { label: 'Adresse', fieldKey: 'adresse', type: FilterCategoryType.TEXT },
  {
    label: 'Usage',
    fieldKey: 'usage',
    type: FilterCategoryType.SELECT,
  },
];

export const SiteTableNotLocatedStore = signalStore(
  withState(createInitialSiteTableState(columns)),
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
    _siteStore: inject(SiteStore),
    _batimentStore: inject(BatimentStore),
    _pdlsStore: inject(PdlsStore),
  })),
  withComputed((store) => ({
    canRead: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.SITES_BATIMENTS,
        PERMISSION_ACTION.READ,
        opId,
      );
    }),
    canWrite: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.SITES_BATIMENTS,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
    canDelete: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.SITES_BATIMENTS,
        PERMISSION_ACTION.DELETE,
        opId,
      );
    }),
    hasSitesNotLocated: computed(() => store._siteStore.sitesNotLocated().length > 0),
  })),
  withComputed((store) => ({
    sites: store._siteStore.sitesNotLocated,
  })),
  withComputed((store) => ({
    isLoading: store._siteStore.isLoading,
    isInitialLoading: store._siteStore.isInitialLoading,
    inventoryLength: computed(() => store.sites().length),
    selectedSite: store._siteStore.selectedSiteId,
    sortValue: computed(() => getSortValue(store.sorts())),
    sortTogglesActive: computed(() => {
      return store.canRead() && getSortTogglesActive(store.sorts());
    }),
    // Colonnes du tri (les filtres passent par la ligne de filtres du header)
    filterSortConfiguration: store.filterSortConfig,
    headersConfig: computed(() =>
      filterSortColumnsToTableHeaders(store.filterSortConfig().columns),
    ),
    _mappedSites: computed(() =>
      mapSitesToTableRows(store.sites(), store.expandedSites()),
    ),
    _expandedBatiments: computed(() => {
      const batiments = store._batimentStore.batimentsEntities();
      const expandedSites = store.expandedSites();
      return batiments.filter((batiment) => expandedSites.has(batiment.id));
    }),
  })),
  withComputed((store) => ({
    _batimentRows: computed(() =>
      buildBatimentRowsBySiteId(store._expandedBatiments(), store.sites()),
    ),
    _searchedSites: computed(() =>
      filterMappedSitesBySearch(store._mappedSites(), store.sites(), store.searchQuery()),
    ),
  })),
  withComputed((store) => ({
    _filteredSites: computed(() =>
      applySitesFilters(
        store._searchedSites(),
        store.filters(),
        buildSitesFilterEnrichment(store._pdlsStore.pdlListEntities()),
      ),
    ),
  })),
  withComputed((store) => ({
    filteredSiteIds: computed(() => store._filteredSites().map((site) => site.id)),
    hasActiveFilters: computed(
      () =>
        countActiveMapFilterCategories(conditionsToMapFilters(store.filters())) > 0 ||
        store.searchQuery().length > 0,
    ),
  })),
  withComputed((store) => ({
    tableRows: computed(() => {
      const config = store.filterSortConfiguration();
      const sorts = store.sorts();
      const filteredSites = store._filteredSites();

      return sorts.length > 0
        ? applySorts(filteredSites, sorts, config)
        : Tools.sortByName(filteredSites);
    }),
    filteredSitesLength: computed(() => store._filteredSites().length),
  })),
  withMethods((store) => ({
    isSiteExpanded: (siteId: string) => store.expandedSites().has(siteId),
    closeExpandedSite: (siteId: string) => {
      const updatedSet = new Set(store.expandedSites());
      updatedSet.delete(siteId);
      store._siteStore.setSelectedSiteId(undefined);
      patchState(store, { expandedSites: updatedSet });
    },
    selectSite: (siteId: string) => {
      store._siteStore.setSelectedSiteId(siteId);
      const updatedSet = new Set(store.expandedSites());
      updatedSet.add(siteId);
      patchState(store, { expandedSites: updatedSet });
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
    setFilterConditions: (filterConditions: FilterCondition[]): void => {
      patchState(store, { filters: filterConditions });
    },
    setSortConditions: (sortConditions: SortCondition[]): void => {
      patchState(store, { sorts: sortConditions });
    },
    setSearchQuery: (query: string): void => {
      patchState(store, { searchQuery: query, expandedSites: new Set() });
    },
  })),
  withHooks({
    onInit(store) {
      trackSearchNoResult({
        module: 'sitesBatiments',
        query: store.searchQuery,
        resultCount: computed(() => store.filteredSitesLength()),
        isLoading: computed(() => store.isLoading()),
      });
    },
  }),
);
