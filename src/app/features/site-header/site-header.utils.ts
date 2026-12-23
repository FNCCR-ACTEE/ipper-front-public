import {
  SITE_HEADER_ALL_SITES_FILTER,
  SITE_HEADER_NOT_LOCATED_FILTER,
  SiteHeaderSelectedFilter,
} from '@features/site-header/site-header.models';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { SiteTableNotLocatedStore } from '@features/site-table-not-located/site-table-not-located.store';

export type SitesTableStore =
  InstanceType<typeof SiteTableStore> | InstanceType<typeof SiteTableNotLocatedStore>;

export interface SitesTableStores {
  located: SitesTableStore;
  notLocated: SitesTableStore;
}

/** Type du filtre correspondant à un id : « Tous mes sites », « Sites non localisés » ou une vue. */
export const toSelectedFilter = (filterId: string): SiteHeaderSelectedFilter => {
  if (filterId === SITE_HEADER_ALL_SITES_FILTER.value) return 'all';
  if (filterId === SITE_HEADER_NOT_LOCATED_FILTER.value) return 'not-located';
  return 'custom';
};

export const getActiveTableStore = (
  selectedFilter: SiteHeaderSelectedFilter,
  tableStores: SitesTableStores,
): SitesTableStore =>
  selectedFilter === 'not-located' ? tableStores.notLocated : tableStores.located;

export const resetTableFilters = (tableStore: SitesTableStore): void => {
  tableStore.setFilterConditions([]);
  tableStore.setSortConditions([]);
};
