import orderBy from 'lodash/orderBy';
import type { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import {
  TYPE_RATTACHEMENT,
  TypeRattachement,
} from '@domains/pdls/models/pdl-type-rattachement.model';
import type { PdlTableRow, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { FilterCondition, StatusFilterRelation } from '@shared/types/filter-sort.types';
import {
  EnergyFilterOption,
  PDL_FILTER_LABELS,
  PdlFiltersState,
} from './pdl-filters.models';

export function isTypeRattachement(value: unknown): value is TypeRattachement {
  return Object.values(TYPE_RATTACHEMENT).some((type) => type === value);
}

function getConditionValues(conditions: FilterCondition[], category: string): string[] {
  const values = conditions
    .filter((condition) => condition.category === category)
    .flatMap(({ value }) => (Array.isArray(value) ? value : [value]))
    .filter((value) => value != null)
    .map(String);
  return [...new Set(values)];
}

export function conditionsToPdlFilters(conditions: FilterCondition[]): PdlFiltersState {
  return {
    typeEnergie: getConditionValues(conditions, PDL_FILTER_LABELS.TYPE_ENERGIE),
    typeRattachement: getConditionValues(
      conditions,
      PDL_FILTER_LABELS.TYPE_RATTACHEMENT,
    ).filter(isTypeRattachement),
  };
}

export function pdlFiltersToConditions(filters: PdlFiltersState): FilterCondition[] {
  return [
    {
      id: 'pdl-type-energie',
      category: PDL_FILTER_LABELS.TYPE_ENERGIE,
      relation: StatusFilterRelation.IS_ONE_OF,
      value: filters.typeEnergie,
    },
    {
      id: 'pdl-type-rattachement',
      category: PDL_FILTER_LABELS.TYPE_RATTACHEMENT,
      relation: StatusFilterRelation.IS_ONE_OF,
      value: filters.typeRattachement,
    },
  ].filter(({ value }) => value.length > 0);
}

export function applyPdlFilters(
  pdls: PdlTableRow[],
  { typeEnergie, typeRattachement }: PdlFiltersState,
): PdlTableRow[] {
  return pdls.filter(
    (pdl) =>
      (typeEnergie.length === 0 || typeEnergie.includes(pdl.typeEnergie)) &&
      (typeRattachement.length === 0 || typeRattachement.includes(pdl.typeRattachement)),
  );
}

export function buildEnergyFilterOptions(
  pdls: PointDeLivraison[],
  typeEnergies: TypeEnergie[],
  selected: string[],
): EnergyFilterOption[] {
  const codes = new Set([...pdls.map((pdl) => pdl.typeEnergie), ...selected]);
  return orderBy(
    typeEnergies
      .filter(({ code }) => codes.has(code))
      .map(({ code, label, iconName }) => ({ value: code, label, iconName })),
    'label',
  );
}
