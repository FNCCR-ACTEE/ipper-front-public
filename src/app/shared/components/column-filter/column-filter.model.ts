import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';

export type ColumnFilterValue = string | number;

export interface ColumnFilterOption<T extends ColumnFilterValue = ColumnFilterValue> {
  value: T;
  label: string;
}

export interface ColumnFilterConfig<T extends ColumnFilterValue = ColumnFilterValue> {
  options: ColumnFilterOption<T>[];
  selected: T[];
  select(selected: T[]): void;
}

export interface FilterableHeaderConfiguration<
  T extends ColumnFilterValue = ColumnFilterValue,
> extends ActeeDataTableHeaderConfiguration {
  filter?: ColumnFilterConfig<T>;
}
