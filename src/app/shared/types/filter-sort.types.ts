export enum FilterCategoryType {
  TEXT = 'text',
  STATUS = 'status',
  NUMBER = 'number',
  SELECT = 'select',
  DATE = 'date',
}

export enum TextFilterRelation {
  EQUALS = 'est',
  NOT_EQUALS = 'n_est_pas',
  CONTAINS = 'contient',
  NOT_CONTAINS = 'ne_contient_pas',
  IS_EMPTY = 'est_vide',
  IS_NOT_EMPTY = 'n_est_pas_vide',
}

export enum StatusFilterRelation {
  EQUALS = 'est',
  NOT_EQUALS = 'n_est_pas',
  IS_ONE_OF = 'est_l_un_de',
  IS_NONE_OF = 'n_est_aucun_de',
  IS_EMPTY = 'est_vide',
  IS_NOT_EMPTY = 'n_est_pas_vide',
}

export enum NumberFilterRelation {
  EQUALS = 'est_egal_a',
  NOT_EQUALS = 'est_different_de',
  LESS_THAN = 'est_inferieur_a',
  GREATER_THAN = 'est_superieur_a',
  LESS_THAN_OR_EQUAL = 'est_egal_ou_inferieur_a',
  GREATER_THAN_OR_EQUAL = 'est_egal_ou_superieur_a',
  IS_EMPTY = 'est_vide',
}

export enum SelectFilterRelation {
  EQUALS = 'select_est',
  NOT_EQUALS = 'select_n_est_pas',
  IS_EMPTY = 'select_est_vide',
  IS_NOT_EMPTY = 'select_n_est_pas_vide',
}

export enum DateFilterRelation {
  EQUALS = 'date_est_le',
  NOT_EQUALS = 'date_n_est_pas_le',
  BEFORE = 'date_est_avant_le',
  AFTER = 'date_est_apres_le',
  ON_OR_BEFORE = 'date_est_le_ou_avant',
  ON_OR_AFTER = 'date_est_le_ou_apres',
  IS_EMPTY = 'date_est_vide',
  IS_NOT_EMPTY = 'date_n_est_pas_vide',
}

export type FilterRelation =
  | TextFilterRelation
  | StatusFilterRelation
  | NumberFilterRelation
  | SelectFilterRelation
  | DateFilterRelation;

export enum LogicalOperator {
  AND = 'et',
  OR = 'ou',
}

export enum SortDirection {
  ASC = 'asc',
  DESC = 'desc',
}

export interface FilterColumnOption {
  label: string;
  value: string | number;
  iconName?: string;
}

export interface ColumnConfig {
  label: string;
  fieldKey: string;
  type: FilterCategoryType;
  options?: FilterColumnOption[];
  defaultRelation?: FilterRelation;
  multiSelectInput?: 'checkboxDropover';
}

export interface FilterCondition {
  id: string;
  category: string;
  relation: FilterRelation;
  value: string | number | string[] | number[] | null;
  logicalOperator?: LogicalOperator;
}

export interface SortCondition {
  id: string;
  category: string;
  direction: SortDirection;
  order: number;
}

export interface FilterSortConfig {
  columns: ColumnConfig[];
}

export interface FilterSortModalData {
  initialTab: 'filter' | 'sort';
  config: FilterSortConfig;
  currentFilters: FilterCondition[];
  currentSorts: SortCondition[];
}

export interface FilterSortModalResult {
  filters: FilterCondition[];
  sorts: SortCondition[];
}

export interface FilterRelationOption {
  label: string;
  value: FilterRelation;
}

export const FILTER_RELATION_OPTIONS: Record<FilterCategoryType, FilterRelationOption[]> =
  {
    [FilterCategoryType.TEXT]: [
      { label: 'est', value: TextFilterRelation.EQUALS },
      { label: "n'est pas", value: TextFilterRelation.NOT_EQUALS },
      { label: 'contient', value: TextFilterRelation.CONTAINS },
      { label: 'ne contient pas', value: TextFilterRelation.NOT_CONTAINS },
      { label: 'est vide', value: TextFilterRelation.IS_EMPTY },
      { label: "n'est pas vide", value: TextFilterRelation.IS_NOT_EMPTY },
    ],
    [FilterCategoryType.STATUS]: [
      { label: 'est', value: StatusFilterRelation.EQUALS },
      { label: "n'est pas", value: StatusFilterRelation.NOT_EQUALS },
      { label: "est l'un de", value: StatusFilterRelation.IS_ONE_OF },
      { label: "n'est aucun de", value: StatusFilterRelation.IS_NONE_OF },
      { label: 'est vide', value: StatusFilterRelation.IS_EMPTY },
      { label: "n'est pas vide", value: StatusFilterRelation.IS_NOT_EMPTY },
    ],
    [FilterCategoryType.NUMBER]: [
      { label: 'est égal à', value: NumberFilterRelation.EQUALS },
      { label: 'est différent de', value: NumberFilterRelation.NOT_EQUALS },
      { label: 'est inférieur à', value: NumberFilterRelation.LESS_THAN },
      { label: 'est supérieur à', value: NumberFilterRelation.GREATER_THAN },
      {
        label: 'est égal ou inférieur à',
        value: NumberFilterRelation.LESS_THAN_OR_EQUAL,
      },
      {
        label: 'est égal ou supérieur à',
        value: NumberFilterRelation.GREATER_THAN_OR_EQUAL,
      },
      { label: 'est vide', value: NumberFilterRelation.IS_EMPTY },
    ],
    [FilterCategoryType.SELECT]: [
      { label: 'est', value: SelectFilterRelation.EQUALS },
      { label: "n'est pas", value: SelectFilterRelation.NOT_EQUALS },
      { label: 'est vide', value: SelectFilterRelation.IS_EMPTY },
      { label: "n'est pas vide", value: SelectFilterRelation.IS_NOT_EMPTY },
    ],
    [FilterCategoryType.DATE]: [
      { label: 'est le', value: DateFilterRelation.EQUALS },
      { label: "n'est pas le", value: DateFilterRelation.NOT_EQUALS },
      { label: 'est avant le', value: DateFilterRelation.BEFORE },
      { label: 'est après le', value: DateFilterRelation.AFTER },
      { label: 'est le ou avant', value: DateFilterRelation.ON_OR_BEFORE },
      { label: 'est le ou après', value: DateFilterRelation.ON_OR_AFTER },
      { label: 'est vide', value: DateFilterRelation.IS_EMPTY },
      { label: "n'est pas vide", value: DateFilterRelation.IS_NOT_EMPTY },
    ],
  };

export const LOGICAL_OPERATOR_OPTIONS = [
  { label: 'et', value: LogicalOperator.AND },
  { label: 'ou', value: LogicalOperator.OR },
];

export const SORT_DIRECTION_OPTIONS_TEXT = [
  { label: 'de A à Z', value: SortDirection.ASC },
  { label: 'de Z à A', value: SortDirection.DESC },
];

export const SORT_DIRECTION_OPTIONS_NUMBER = [
  { label: 'Ordre croissant', value: SortDirection.ASC },
  { label: 'Ordre décroissant', value: SortDirection.DESC },
];

export const SORT_DIRECTION_OPTIONS_STATUS = [
  { label: 'Ordre chronologique', value: SortDirection.ASC },
  { label: 'Ordre antéchronologique', value: SortDirection.DESC },
];

export const SORT_DIRECTION_OPTIONS_SELECT = [
  { label: 'de A à Z', value: SortDirection.ASC },
  { label: 'de Z à A', value: SortDirection.DESC },
];

export const SORT_DIRECTION_OPTIONS_DATE = [
  { label: 'Ordre chronologique', value: SortDirection.ASC },
  { label: 'Ordre antéchronologique', value: SortDirection.DESC },
];
