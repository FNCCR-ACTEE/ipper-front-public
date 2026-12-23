import { SortCondition } from '@shared/types/filter-sort.types';
import { FilterCondition } from '@shared/types/filter-sort.types';

export const SITES_VIEW_FILTERS_ENTITY = 'sites';
export const SITES_CARTO_VIEW_FILTERS_ENTITY = 'sites_carto';
export const PDLS_VIEW_FILTERS_ENTITY = 'pdls';

export interface ViewFilters {
  name: string;
  icon: string;
  opId: string;
  id: string;
  userId?: string;
  isHidden?: boolean;
  /** `null` tant que l'utilisateur n'a jamais réordonné ses vues. */
  position?: number | null;
  filters: {
    entity?: string;
    filters: FilterCondition[];
    sort: SortCondition[];
  };
}

export interface ViewFilterVisibility {
  id: string;
  isHidden: boolean;
}
