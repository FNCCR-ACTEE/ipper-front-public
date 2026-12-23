import { inject, Provider } from '@angular/core';
import { SITES_VIEW_FILTERS_ENTITY } from '@domains/view-filters/view-filters.model';
import { provideManageFilterViews } from '@features/manage-filter-views/manage-filter-views.facade';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { normalizeSitesFilterConditions } from '@features/sites-filters/sites-filters.utils';

export function provideSitesManageFilterViews(): Provider[] {
  return provideManageFilterViews(() => {
    const siteTableStore = inject(SiteTableStore);
    return {
      entity: SITES_VIEW_FILTERS_ENTITY,
      countResults: (view) =>
        siteTableStore.countSitesMatchingFilters(
          normalizeSitesFilterConditions(view.filters?.filters ?? []),
        ),
    };
  });
}
