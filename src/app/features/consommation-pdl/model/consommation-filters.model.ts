import { ColumnFilterOption } from '@shared/components/column-filter/column-filter.model';
import {
  CONSOMMATION_STATUS,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';

export interface ConsommationFilters {
  annees: number[];
  mois: number[];
  statuts: ConsommationStatus[];
}

export type ConsommationFilterOption = ColumnFilterOption<number>;

export type ConsommationSourceFilterOption = ColumnFilterOption<ConsommationStatus>;

export const EMPTY_CONSOMMATION_FILTERS: ConsommationFilters = {
  annees: [],
  mois: [],
  statuts: [],
};

export const SOURCE_FILTER_ORDER: readonly ConsommationStatus[] = [
  CONSOMMATION_STATUS.CONFLICT,
  CONSOMMATION_STATUS.API,
  CONSOMMATION_STATUS.MANUAL,
  CONSOMMATION_STATUS.PENDING,
  CONSOMMATION_STATUS.MANUAL_CORRECTION,
];
