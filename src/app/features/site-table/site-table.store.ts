import { computed, inject } from '@angular/core';
import { FeatureFlagsStore } from '@domains/feature-flags/feature-flags.store';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SiteStore } from '@domains/sites/sites.store';
import { trackSearchNoResult } from '@core/analytics/track-search';
import {
  buildBatimentRowsBySiteId,
  createInitialSiteTableState,
  filterMappedSitesBySearch,
  initialSortingCondition,
  mapSitesToTableRows,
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
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { map, of, pipe, switchMap, tap, timer } from 'rxjs';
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
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';
import { FilterCategoryType } from '@shared/types/filter-sort.types';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  applySitesFilters,
  buildSitesFilterEnrichment,
  conditionsToMapFilters,
  countActiveMapFilterCategories,
} from '@features/sites-filters/sites-filters.utils';
import { SITES_SURFACE_FILTER_COLUMN } from '@features/sites-filters/sites-filters.models';
import { SiteTableMode } from '@features/site-table/edit/site-table-edit.model';

const columns = [
  {
    label: 'Vérifié',
    fieldKey: 'verified',
    type: FilterCategoryType.SELECT,
  },
  { label: 'Sites', fieldKey: 'nom', type: FilterCategoryType.TEXT },
  { label: 'Commune', fieldKey: 'commune', type: FilterCategoryType.SELECT },
  { label: 'Adresse', fieldKey: 'adresse', type: FilterCategoryType.TEXT },
  { label: 'Usage', fieldKey: 'usage', type: FilterCategoryType.SELECT },
  {
    label: 'Performance énergétique',
    fieldKey: 'niveauHpe',
    type: FilterCategoryType.SELECT,
  },
  SITES_SURFACE_FILTER_COLUMN,
];

export const EDIT_MODE_SEARCH_DEBOUNCE_MS = 400;

export const SiteTableStore = signalStore(
  withState(createInitialSiteTableState(columns)),
  withState({ mode: 'lecture' as SiteTableMode, _appliedSearchQuery: '' }),
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
    _siteStore: inject(SiteStore),
    _batimentStore: inject(BatimentStore),
    _pdlsStore: inject(PdlsStore),
    _featureFlagsStore: inject(FeatureFlagsStore),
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
    isInlineEditEnabled: computed(() =>
      store._featureFlagsStore.isEnabled()('siteTableInlineEdit'),
    ),
  })),
  withComputed((store) => ({
    sites: store._siteStore.entities,
    isEditMode: computed(() => store.mode() === 'edition'),
  })),
  withComputed((store) => ({
    _displayedExpandedSites: computed(() =>
      store.isEditMode()
        ? new Set(store.sites().map((site) => site.id))
        : store.expandedSites(),
    ),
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
    filterSortConfiguration: store.filterSortConfig,
    _mappedSites: computed(() =>
      mapSitesToTableRows(store.sites(), store._displayedExpandedSites()),
    ),
    _expandedBatiments: computed(() => {
      const batiments = store._batimentStore.batimentsEntities();
      const expandedSites = store._displayedExpandedSites();
      return batiments.filter((batiment) => expandedSites.has(batiment.id));
    }),
  })),
  withComputed((store) => ({
    _batimentRows: computed(() =>
      buildBatimentRowsBySiteId(store._expandedBatiments(), store._siteStore.entities()),
    ),
    _searchedSites: computed(() =>
      filterMappedSitesBySearch(
        store._mappedSites(),
        store.sites(),
        store._appliedSearchQuery(),
      ),
    ),
  })),
  withComputed((store) => ({
    _filterEnrichment: computed(() =>
      buildSitesFilterEnrichment(store._pdlsStore.pdlListEntities()),
    ),
  })),
  withComputed((store) => ({
    _filteredSites: computed(() =>
      applySitesFilters(
        store._searchedSites(),
        store.filters(),
        store._filterEnrichment(),
      ),
    ),
  })),
  withComputed((store) => ({
    filteredSiteIds: computed(() => store._filteredSites().map((site) => site.id)),
    hasActiveFilters: computed(
      () =>
        countActiveMapFilterCategories(conditionsToMapFilters(store.filters())) > 0 ||
        store._appliedSearchQuery().length > 0,
    ),
  })),
  withComputed((store) => ({
    tableRows: computed(() => {
      const batimentsBySiteId = store._batimentRows();
      const config = store.filterSortConfiguration();
      const sorts = store.sorts();
      const filteredSites = store._filteredSites();

      const sortedSites =
        sorts.length > 0
          ? applySorts(filteredSites, sorts, config)
          : Tools.sortByName(filteredSites);

      return sortedSites.flatMap((site) => {
        const batimentRows = batimentsBySiteId[site.id];
        return batimentRows ? [site, ...batimentRows] : [site];
      });
    }),
    filteredSitesLength: computed(() => store._filteredSites().length),
  })),
  withMethods((store) => {
    // TODO: remplacer par un signal debouncé natif à la montée en Angular 22.
    const applySearchQuery = rxMethod<{ query: string; delayMs: number }>(
      pipe(
        switchMap(({ query, delayMs }) =>
          delayMs === 0 ? of(query) : timer(delayMs).pipe(map(() => query)),
        ),
        tap((query) => patchState(store, { _appliedSearchQuery: query })),
      ),
    );

    return {
      /** Nombre de sites correspondant à des conditions données (hors recherche textuelle). */
      countSitesMatchingFilters: (conditions: FilterCondition[]): number =>
        applySitesFilters(store._mappedSites(), conditions, store._filterEnrichment())
          .length,
      isSiteExpanded: (siteId: string) => store.expandedSites().has(siteId),
      closeExpandedSite: (siteId: string) => {
        if (store.isEditMode()) {
          return;
        }
        const updatedSet = new Set(store.expandedSites());
        updatedSet.delete(siteId);
        store._siteStore.setSelectedSiteId(undefined);
        patchState(store, { expandedSites: updatedSet });
      },
      selectSite: (siteId: string) => {
        if (store.isEditMode()) {
          return;
        }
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
        if (store.isEditMode()) {
          patchState(store, { searchQuery: query });
          applySearchQuery({ query, delayMs: query ? EDIT_MODE_SEARCH_DEBOUNCE_MS : 0 });
        } else {
          patchState(store, { searchQuery: query, expandedSites: new Set() });
          applySearchQuery({ query, delayMs: 0 });
        }
      },
      enterEditMode: (): void => {
        patchState(store, { mode: 'edition' });
        store._batimentStore.loadAllBatiments();
      },
      exitEditMode: (): void => {
        if (store.searchQuery()) {
          patchState(store, { mode: 'lecture', expandedSites: new Set() });
        } else {
          patchState(store, { mode: 'lecture' });
        }
        applySearchQuery({ query: store.searchQuery(), delayMs: 0 });
      },
    };
  }),
  withHooks({
    onInit(store) {
      trackSearchNoResult({
        module: 'sitesBatiments',
        query: store._appliedSearchQuery,
        resultCount: computed(() => store.filteredSitesLength()),
        isLoading: computed(() => store.isLoading()),
      });
    },
  }),
);
