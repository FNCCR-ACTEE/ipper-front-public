import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { isViewFilterEntity } from '@domains/view-filters/view-filters.utils';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { MANAGE_FILTER_VIEWS_CONFIG } from '@features/manage-filter-views/manage-filter-views.models';

export const ManageFilterViewsStore = signalStore(
  withProps(() => ({
    _viewFiltersStore: inject(ViewFiltersStore),
    _config: inject(MANAGE_FILTER_VIEWS_CONFIG),
  })),
  withComputed((store) => ({
    views: computed(() =>
      store._viewFiltersStore
        .entities()
        .filter((view) => isViewFilterEntity(view, store._config.entity)),
    ),
    viewFiltersById: store._viewFiltersStore.entityMap,
  })),
  withComputed((store) => ({
    viewNames: computed(() => store.views().map(({ name }) => name)),
  })),
);
