import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { computed, inject } from '@angular/core';
import { FilterSelectOption } from '@shared/components/filter-select/filter-select.model';
import {
  SITE_HEADER_ALL_SITES_FILTER,
  SITE_HEADER_NOT_LOCATED_FILTER,
} from '@features/site-header/site-header.models';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { SITES_VIEW_FILTERS_ENTITY } from '@domains/view-filters/view-filters.model';
import { isViewFilterEntity } from '@domains/view-filters/view-filters.utils';
import { SiteStore } from '@domains/sites/sites.store';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { SiteTableNotLocatedStore } from '@features/site-table-not-located/site-table-not-located.store';
import { normalizeSitesFilterConditions } from '@features/sites-filters/sites-filters.utils';
import { SitesTableStores } from '@features/site-header/site-header.utils';

export const SiteHeaderStore = signalStore(
  withProps(() => ({
    _viewFiltersStore: inject(ViewFiltersStore),
    _siteStore: inject(SiteStore),
    _siteTableStore: inject(SiteTableStore),
    _siteTableNotLocatedStore: inject(SiteTableNotLocatedStore),
  })),
  withProps((store) => ({
    tableStores: {
      located: store._siteTableStore,
      notLocated: store._siteTableNotLocatedStore,
    } satisfies SitesTableStores,
  })),
  withComputed((store) => ({
    /** Toutes les vues des sites, dans l'ordre du sélecteur, masquées comprises. */
    sitesViewFilters: computed(() =>
      store._viewFiltersStore
        .entities()
        .filter((view) => isViewFilterEntity(view, SITES_VIEW_FILTERS_ENTITY)),
    ),
    isViewFiltersLoading: store._viewFiltersStore.isLoading,
    isSitesLoading: store._siteStore.isLoading,
    inventoryLength: store._siteTableStore.inventoryLength,
    hasSitesNotLocated: computed(() => store._siteStore.sitesNotLocated().length > 0),
  })),
  withComputed((store) => ({
    displayedSitesViewFilters: computed(() =>
      store.sitesViewFilters().filter(({ isHidden }) => !isHidden),
    ),
  })),
  withComputed((store) => ({
    filterList: computed<FilterSelectOption[]>(() => {
      const viewFilters = store.displayedSitesViewFilters().map((view) => ({
        value: view.id,
        label: view.name,
        count: store._siteTableStore.countSitesMatchingFilters(
          normalizeSitesFilterConditions(view.filters?.filters ?? []),
        ),
      }));
      const sitesCount = store._siteStore.entities().length;
      const sitesNotLocatedCount = store._siteStore.sitesNotLocated().length;

      return [
        { ...SITE_HEADER_ALL_SITES_FILTER, count: sitesCount },
        ...(sitesNotLocatedCount > 0
          ? [{ ...SITE_HEADER_NOT_LOCATED_FILTER, count: sitesNotLocatedCount }]
          : []),
        ...viewFilters,
      ];
    }),
  })),
);
