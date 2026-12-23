import { FilterSelectOption } from '@shared/components/filter-select/filter-select.model';

export type SiteHeaderSelectedFilter = 'all' | 'not-located' | 'custom';

export const SITE_HEADER_ALL_SITES_FILTER: FilterSelectOption = {
  value: 'all',
  label: 'Tous mes sites',
};

export const SITE_HEADER_NOT_LOCATED_FILTER: FilterSelectOption = {
  value: 'not-located',
  label: 'Sites non localisés',
  variant: 'error',
};

export const NOT_LOCATED_EDIT_MESSAGE =
  "L'édition n'est pas disponible pour les sites non-localisés";
