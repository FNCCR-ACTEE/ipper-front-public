import orderBy from 'lodash/orderBy';
import {
  FilterCondition,
  SortCondition,
  FilterRelation,
  TextFilterRelation,
  StatusFilterRelation,
  NumberFilterRelation,
  SelectFilterRelation,
  DateFilterRelation,
  LogicalOperator,
  SortDirection,
  FilterSortConfig,
  FilterCategoryType,
} from '../types/filter-sort.types';
import { Tools } from './tools';

export function applyFilters<T extends Record<string, unknown>>(
  data: T[],
  conditions: FilterCondition[],
  config: FilterSortConfig,
): T[] {
  if (conditions.length === 0) {
    return data;
  }

  return data.filter((item) => evaluateConditions(item, conditions, config));
}

export function applySorts<T extends Record<string, unknown>>(
  data: T[],
  conditions: SortCondition[],
  config: FilterSortConfig,
): T[] {
  if (conditions.length === 0) {
    return data;
  }

  const sortedConditions = [...conditions].sort((a, b) => a.order - b.order);

  const iteratees = sortedConditions.map((condition) => {
    const column = config.columns.find((col) => col.label === condition.category);
    const fieldKey = column ? column.fieldKey : condition.category;

    // Pour les colonnes TEXT ou SELECT, normaliser pour un tri insensible à la casse et aux accents
    if (
      column &&
      (column.type === FilterCategoryType.TEXT ||
        column.type === FilterCategoryType.SELECT)
    ) {
      return (item: T) => {
        const value = item[fieldKey];
        const isEmpty =
          value == null || (typeof value === 'string' && value.trim() === '');
        if (isEmpty) {
          return '\uffff';
        }
        if (typeof value === 'string') {
          return Tools.normalizeString(value.toLowerCase());
        }
        return value ?? '';
      };
    }

    // Pour les colonnes DATE, trier par timestamp; les valeurs vides en premier en ASC, en dernier en DESC
    if (column && column.type === FilterCategoryType.DATE) {
      return (item: T) => {
        const time = toTimestamp(item[fieldKey]);
        return time ?? Number.MIN_SAFE_INTEGER;
      };
    }

    return fieldKey;
  });

  const orders = sortedConditions.map((condition) =>
    condition.direction === SortDirection.ASC ? 'asc' : 'desc',
  ) as ('asc' | 'desc')[];

  return orderBy(data, iteratees, orders);
}

function evaluateConditions<T extends Record<string, unknown>>(
  item: T,
  conditions: FilterCondition[],
  config: FilterSortConfig,
): boolean {
  if (conditions.length === 0) return true;

  const groups: FilterCondition[][] = [];
  let currentGroup: FilterCondition[] = [];

  conditions.forEach((condition, index) => {
    // Si l'élément courant a un OR, on commence un nouveau groupe
    if (index > 0 && condition.logicalOperator === LogicalOperator.OR) {
      groups.push(currentGroup);
      currentGroup = [];
    }
    currentGroup.push(condition);
  });

  // Ajouter le dernier groupe
  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups.some((group) =>
    group.every((condition) => evaluateSingleCondition(item, condition, config)),
  );
}

function evaluateSingleCondition<T extends Record<string, unknown>>(
  item: T,
  condition: FilterCondition,
  config: FilterSortConfig,
): boolean {
  const column = config.columns.find((col) => col.label === condition.category);
  if (!column) return true;

  const value = item[column.fieldKey];

  if (isTextRelation(condition.relation)) {
    return evaluateTextFilter(value, condition.relation, condition.value);
  } else if (isStatusRelation(condition.relation)) {
    return evaluateStatusFilter(value, condition.relation, condition.value);
  } else if (isNumberRelation(condition.relation)) {
    return evaluateNumberFilter(value, condition.relation, condition.value);
  } else if (isSelectRelation(condition.relation)) {
    return evaluateSelectFilter(value, condition.relation, condition.value);
  } else if (isDateRelation(condition.relation)) {
    return evaluateDateFilter(value, condition.relation, condition.value);
  }

  return true;
}

function evaluateTextFilter(
  value: unknown,
  relation: FilterRelation,
  filterValue: unknown,
): boolean {
  const strValue = value != null ? String(value).toLowerCase() : '';
  const strFilterValue = filterValue != null ? String(filterValue).toLowerCase() : '';

  switch (relation) {
    case TextFilterRelation.EQUALS:
      return strValue === strFilterValue;
    case TextFilterRelation.NOT_EQUALS:
      return strValue !== strFilterValue;
    case TextFilterRelation.CONTAINS:
      return strValue.includes(strFilterValue);
    case TextFilterRelation.NOT_CONTAINS:
      return !strValue.includes(strFilterValue);
    case TextFilterRelation.IS_EMPTY:
      return value === null || value === undefined || strValue === '';
    case TextFilterRelation.IS_NOT_EMPTY:
      return value !== null && value !== undefined && strValue !== '';
    default:
      return true;
  }
}

function evaluateStatusFilter(
  value: unknown,
  relation: FilterRelation,
  filterValue: unknown,
): boolean {
  const strValue = value != null ? String(value) : '';
  const filterValues = Array.isArray(filterValue)
    ? filterValue.map((v) => String(v))
    : filterValue != null
      ? [String(filterValue)]
      : [];

  switch (relation) {
    case StatusFilterRelation.EQUALS:
      return filterValues.length > 0 && strValue === filterValues[0];
    case StatusFilterRelation.NOT_EQUALS:
      return filterValues.length > 0 && strValue !== filterValues[0];
    case StatusFilterRelation.IS_ONE_OF:
      return filterValues.includes(strValue);
    case StatusFilterRelation.IS_NONE_OF:
      return !filterValues.includes(strValue);
    case StatusFilterRelation.IS_EMPTY:
      return value === null || value === undefined || strValue === '';
    case StatusFilterRelation.IS_NOT_EMPTY:
      return value !== null && value !== undefined && strValue !== '';
    default:
      return true;
  }
}

function evaluateNumberFilter(
  value: unknown,
  relation: FilterRelation,
  filterValue: unknown,
): boolean {
  const numValue = value != null ? Number(value) : null;
  const numFilterValue = filterValue != null ? Number(filterValue) : null;

  if (relation === NumberFilterRelation.IS_EMPTY) {
    return value === null || value === undefined || isNaN(Number(value));
  }

  if (numValue === null || numValue === undefined || isNaN(numValue)) return false;
  if (numFilterValue === null || numFilterValue === undefined || isNaN(numFilterValue))
    return false;

  switch (relation) {
    case NumberFilterRelation.EQUALS:
      return numValue === numFilterValue;
    case NumberFilterRelation.NOT_EQUALS:
      return numValue !== numFilterValue;
    case NumberFilterRelation.LESS_THAN:
      return numValue < numFilterValue;
    case NumberFilterRelation.GREATER_THAN:
      return numValue > numFilterValue;
    case NumberFilterRelation.LESS_THAN_OR_EQUAL:
      return numValue <= numFilterValue;
    case NumberFilterRelation.GREATER_THAN_OR_EQUAL:
      return numValue >= numFilterValue;
    default:
      return true;
  }
}

function isTextRelation(relation: FilterRelation): boolean {
  return Object.values(TextFilterRelation).includes(relation as TextFilterRelation);
}

function isStatusRelation(relation: FilterRelation): boolean {
  return Object.values(StatusFilterRelation).includes(relation as StatusFilterRelation);
}

function isNumberRelation(relation: FilterRelation): boolean {
  return Object.values(NumberFilterRelation).includes(relation as NumberFilterRelation);
}

function isSelectRelation(relation: FilterRelation): boolean {
  return Object.values(SelectFilterRelation).includes(relation as SelectFilterRelation);
}

function isDateRelation(relation: FilterRelation): boolean {
  return Object.values(DateFilterRelation).includes(relation as DateFilterRelation);
}

function toDayString(value: unknown): string | null {
  if (value == null || value === '') return null;
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function toTimestamp(value: unknown): number | null {
  if (value == null || value === '') return null;
  const time = new Date(String(value)).getTime();
  return isNaN(time) ? null : time;
}

function evaluateDateFilter(
  value: unknown,
  relation: FilterRelation,
  filterValue: unknown,
): boolean {
  if (relation === DateFilterRelation.IS_EMPTY) {
    return toDayString(value) === null;
  }
  if (relation === DateFilterRelation.IS_NOT_EMPTY) {
    return toDayString(value) !== null;
  }

  const itemDay = toDayString(value);
  const filterDay = toDayString(filterValue);
  if (itemDay === null || filterDay === null) return false;

  switch (relation) {
    case DateFilterRelation.EQUALS:
      return itemDay === filterDay;
    case DateFilterRelation.NOT_EQUALS:
      return itemDay !== filterDay;
    case DateFilterRelation.BEFORE:
      return itemDay < filterDay;
    case DateFilterRelation.AFTER:
      return itemDay > filterDay;
    case DateFilterRelation.ON_OR_BEFORE:
      return itemDay <= filterDay;
    case DateFilterRelation.ON_OR_AFTER:
      return itemDay >= filterDay;
    default:
      return true;
  }
}

function evaluateSelectFilter(
  value: unknown,
  relation: FilterRelation,
  filterValue: unknown,
): boolean {
  const strValue = value != null ? String(value) : '';
  const strFilterValue = filterValue != null ? String(filterValue) : '';

  switch (relation) {
    case SelectFilterRelation.EQUALS:
      return strValue === strFilterValue;
    case SelectFilterRelation.NOT_EQUALS:
      return strValue !== strFilterValue;
    case SelectFilterRelation.IS_EMPTY:
      return value === null || value === undefined || strValue === '';
    case SelectFilterRelation.IS_NOT_EMPTY:
      return value !== null && value !== undefined && strValue !== '';
    default:
      return true;
  }
}

export function getSortValue(sortConditions: SortCondition[]): {
  active: string | null;
  direction: SortDirection;
} {
  if (sortConditions[0] === undefined) {
    return {
      active: null,
      direction: SortDirection.ASC,
    };
  }
  return {
    active: sortConditions[0].category,
    direction: sortConditions[0].direction,
  };
}

export function getSortTogglesActive(sortConditions: SortCondition[]): boolean {
  return (
    sortConditions.length < 1 ||
    (sortConditions.length === 1 && sortConditions[0].id === 'simple')
  );
}

export function toSelection(value: string[] | string | null): string[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}

export function sameSelection(current: string[], next: string[]): boolean {
  return (
    current.length === next.length && current.every((item, index) => item === next[index])
  );
}
