import { InjectionToken } from '@angular/core';
import { ViewFilters } from '@domains/view-filters/view-filters.model';

export interface ManageFilterViewsConfig {
  entity: string;
  countResults: (view: ViewFilters) => number;
}

export const MANAGE_FILTER_VIEWS_CONFIG = new InjectionToken<ManageFilterViewsConfig>(
  'MANAGE_FILTER_VIEWS_CONFIG',
);

export interface ManageFilterViewsRow {
  id: string;
  name: string;
  count: number;
  displayed: boolean;
}

export interface ManageFilterViewsDraftItem {
  id: string;
  displayed: boolean;
}
