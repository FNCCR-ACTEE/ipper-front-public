import { inject, Provider } from '@angular/core';
import { PDLS_VIEW_FILTERS_ENTITY } from '@domains/view-filters/view-filters.model';
import { provideManageFilterViews } from '@features/manage-filter-views/manage-filter-views.facade';
import { PdlListStore } from './pdl-list.store';

export function providePdlsManageFilterViews(): Provider[] {
  return provideManageFilterViews(() => {
    const pdlListStore = inject(PdlListStore);
    return {
      entity: PDLS_VIEW_FILTERS_ENTITY,
      countResults: (view) =>
        pdlListStore.countPdlsMatchingFilters(view.filters?.filters ?? []),
    };
  });
}
