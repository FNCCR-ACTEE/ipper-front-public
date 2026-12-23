import { ConsommationStatus } from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import {
  ConsommationFilterOption,
  ConsommationFilters,
  ConsommationSourceFilterOption,
  SOURCE_FILTER_ORDER,
} from './model/consommation-filters.model';
import {
  ConsommationMensuelleRow,
  SOURCE_TAG_CONFIG,
} from './model/consommation-pdl.types';

export type ConsommationFilterable = Pick<
  ConsommationMensuelleRow,
  'annee' | 'mois' | 'status'
>;

function matchesYears(row: ConsommationFilterable, annees: number[]): boolean {
  return annees.length === 0 || annees.includes(row.annee);
}

function matchesMonths(row: ConsommationFilterable, mois: number[]): boolean {
  return mois.length === 0 || mois.includes(row.mois);
}

function matchesStatuses(
  row: ConsommationFilterable,
  statuts: ConsommationStatus[],
): boolean {
  return statuts.length === 0 || statuts.includes(row.status);
}

export function matchesConsommationFilters(
  row: ConsommationFilterable,
  filters: ConsommationFilters,
): boolean {
  return (
    matchesYears(row, filters.annees) &&
    matchesMonths(row, filters.mois) &&
    matchesStatuses(row, filters.statuts)
  );
}

export function availableYearOptions(
  rows: readonly ConsommationFilterable[],
  filters: ConsommationFilters,
): ConsommationFilterOption[] {
  const years = new Set(filters.annees);
  for (const row of rows) {
    if (matchesMonths(row, filters.mois) && matchesStatuses(row, filters.statuts)) {
      years.add(row.annee);
    }
  }
  return [...years]
    .sort((a, b) => b - a)
    .map((value) => ({ value, label: String(value) }));
}

export function availableMonthOptions(
  rows: readonly ConsommationFilterable[],
  filters: ConsommationFilters,
): ConsommationFilterOption[] {
  const months = new Set(filters.mois);
  for (const row of rows) {
    if (matchesYears(row, filters.annees) && matchesStatuses(row, filters.statuts)) {
      months.add(row.mois);
    }
  }
  return [...months]
    .sort((a, b) => a - b)
    .map((value) => ({ value, label: ConsommationUtils.getMonthLabel(value) }));
}

export function availableSourceOptions(
  rows: readonly ConsommationFilterable[],
  filters: ConsommationFilters,
  distributor: string,
): ConsommationSourceFilterOption[] {
  const statuses = new Set(filters.statuts);
  for (const row of rows) {
    if (matchesYears(row, filters.annees) && matchesMonths(row, filters.mois)) {
      statuses.add(row.status);
    }
  }
  return SOURCE_FILTER_ORDER.filter((status) => statuses.has(status)).map((value) => ({
    value,
    label: SOURCE_TAG_CONFIG[value].label(distributor),
  }));
}
