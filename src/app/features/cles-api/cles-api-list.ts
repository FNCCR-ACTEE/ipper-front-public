import { InjectionToken, Signal } from '@angular/core';
import { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { SortDirection } from '@shared/types/filter-sort.types';
import { ApiKeyRow } from './cles-api.model';

export interface ClesApiListController {
  dataTable: Signal<ActeeDataTableDataConfiguration<ApiKeyRow>[]>;
  sortValue: Signal<{ active: string | null; direction: SortDirection }>;
  sortTogglesActive: Signal<boolean>;
  searchQuery: Signal<string>;
  activeOnly: Signal<boolean>;
  filterCount: Signal<number>;
  sortCount: Signal<number>;
  resultsCount: Signal<number>;
  setSearchQuery(query: string): void;
  setActiveOnly(activeOnly: boolean): void;
  setSimpleSorting(condition: { active: string | null; direction: 'asc' | 'desc' }): void;
  toggleColumnSort(column: string): void;
  clearSorting(): void;
}

export const CLES_API_LIST = new InjectionToken<ClesApiListController>('CLES_API_LIST');
