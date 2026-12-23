import orderBy from 'lodash/orderBy';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { Site } from '@domains/sites/sites.models';
import { UsagesUtils } from '@shared/tools/usages.utils';
import { SiteTableRow } from '@features/site-table/site-table.model';
import {
  FilterCondition,
  FilterRelation,
  LogicalOperator,
  NumberFilterRelation,
  SelectFilterRelation,
  StatusFilterRelation,
  TextFilterRelation,
} from '@shared/types/filter-sort.types';
import {
  EMPTY_SITES_FILTERS,
  NIVEAU_HPE_FILTER_OPTIONS,
  SITES_FILTER_LABELS,
  SITES_SURFACE_FILTER_COLUMN,
  SitesFiltersFormModel,
  SitesFiltersOptions,
  SitesFiltersState,
} from './sites-filters.models';

/** Parse une saisie de surface (string du form) en nombre, ou null si vide/invalide. */
export function parseSurface(value: string | number | null): number | null {
  if (value == null || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function stateToFormModel(state: SitesFiltersState): SitesFiltersFormModel {
  return {
    energyTypes: state.energyTypes,
    usages: state.usages,
    communes: state.communes,
    niveauxHpe: state.niveauxHpe,
    surfaceMin: state.surfaceMin != null ? String(state.surfaceMin) : '',
    surfaceMax: state.surfaceMax != null ? String(state.surfaceMax) : '',
    constructionPeriod: state.constructionPeriod,
  };
}

export function formModelToState(model: SitesFiltersFormModel): SitesFiltersState {
  return {
    energyTypes: model.energyTypes,
    usages: model.usages,
    communes: model.communes,
    niveauxHpe: model.niveauxHpe,
    surfaceMin: parseSurface(model.surfaceMin),
    surfaceMax: parseSurface(model.surfaceMax),
    constructionPeriod: model.constructionPeriod,
  };
}

export interface SitesFilterEnrichment {
  energyTypesBySiteId: ReadonlyMap<string, readonly string[]>;
  // TODO: réactiver quand l'API sites exposera l'année de construction
  // constructionYearBySiteId: ReadonlyMap<string, number | null>;
}

/** Codes d'énergie réellement portés par au moins un PDL du périmètre. */
export function energyTypeCodesOnPerimeter(
  energyTypesBySiteId: ReadonlyMap<string, readonly string[]>,
): Set<string> {
  const codes = new Set<string>();
  for (const siteEnergyTypes of energyTypesBySiteId.values()) {
    for (const code of siteEnergyTypes) {
      codes.add(code);
    }
  }
  return codes;
}

/** Usages principaux réellement portés par au moins un site du périmètre. */
export function usageCodesOnPerimeter(
  sites: readonly { usagePrincipal?: string | null }[],
): Set<string> {
  const codes = new Set<string>();
  for (const site of sites) {
    if (site.usagePrincipal) {
      codes.add(site.usagePrincipal);
    }
  }
  return codes;
}

export function buildSitesFilterEnrichment(
  pdls: PointDeLivraison[],
): SitesFilterEnrichment {
  const energyTypesBySiteId = new Map<string, string[]>();

  for (const pdl of pdls) {
    for (const siteDistribution of pdl.distribution.items) {
      const siteId = siteDistribution.siteId;
      const existing = energyTypesBySiteId.get(siteId) ?? [];
      if (!existing.includes(pdl.typeEnergie)) {
        energyTypesBySiteId.set(siteId, [...existing, pdl.typeEnergie]);
      }
    }
  }

  // TODO: réactiver quand l'API sites exposera l'année de construction
  // const constructionYearBySiteId = new Map<string, number | null>();
  // for (const siteBatiments of batimentsPerSite) {
  //   const years = siteBatiments.batiments
  //     .map((batiment) => batiment.anneeConstruction)
  //     .filter((year): year is number => year != null && year > 0);
  //   constructionYearBySiteId.set(
  //     siteBatiments.id,
  //     years.length > 0 ? Math.min(...years) : null,
  //   );
  // }

  return { energyTypesBySiteId };
}

/** Niveaux de performance énergétique réellement portés par au moins un site du périmètre. */
export function niveauxHpeOnPerimeter(
  sites: readonly { niveauHpe?: string | null }[],
): Set<string> {
  return new Set(sites.map((site) => site.niveauHpe ?? NiveauHpe.NonRenseigne));
}

export function communeOptionsOnPerimeter(
  sites: readonly Site[],
  selected: readonly string[] = [],
): SitesFiltersOptions['communeOptions'] {
  const communes = new Set<string>(selected);
  for (const site of sites) {
    const commune = AdressesUtils.formatCommuneResolue(
      AdressesUtils.resolveAdresse(site),
    );
    if (commune) {
      communes.add(commune);
    }
  }
  return [...communes]
    .sort((a, b) => a.localeCompare(b, 'fr'))
    .map((commune) => ({ label: commune, value: commune }));
}

export function buildSitesFilterOptions(
  sites: readonly Site[],
  energyTypesBySiteId: ReadonlyMap<string, readonly string[]>,
  typeEnergies: readonly TypeEnergie[],
  selected: SitesFiltersState = EMPTY_SITES_FILTERS,
): SitesFiltersOptions {
  const usages = new Set([...usageCodesOnPerimeter(sites), ...selected.usages]);
  const niveauxHpe = new Set([...niveauxHpeOnPerimeter(sites), ...selected.niveauxHpe]);
  const energyTypes = new Set([
    ...energyTypeCodesOnPerimeter(
      new Map(sites.map((site) => [site.id, energyTypesBySiteId.get(site.id) ?? []])),
    ),
    ...selected.energyTypes,
  ]);

  return {
    usageOptions: UsagesUtils.usageOptions.filter((option) => usages.has(option.value)),
    energySelectOptions: orderBy(
      typeEnergies
        .filter((type) => energyTypes.has(type.code))
        .map((type) => ({
          value: type.code,
          label: type.label,
          iconName: type.iconName,
        })),
      'label',
    ),
    communeOptions: communeOptionsOnPerimeter(sites, selected.communes),
    niveauHpeOptions: NIVEAU_HPE_FILTER_OPTIONS.filter((option) =>
      niveauxHpe.has(option.value),
    ),
  };
}

export function mapFiltersToConditions(state: SitesFiltersState): FilterCondition[] {
  const conditions: FilterCondition[] = [];

  if (state.energyTypes.length > 0) {
    conditions.push({
      id: 'map-energy',
      category: SITES_FILTER_LABELS.ENERGY_TYPES,
      relation: StatusFilterRelation.IS_ONE_OF,
      value: state.energyTypes,
    });
  }

  if (state.usages.length > 0) {
    conditions.push({
      id: 'map-usages',
      category: SITES_FILTER_LABELS.USAGES,
      relation: StatusFilterRelation.IS_ONE_OF,
      value: state.usages,
    });
  }

  if (state.communes.length > 0) {
    conditions.push({
      id: 'map-communes',
      category: SITES_FILTER_LABELS.COMMUNES,
      relation: StatusFilterRelation.IS_ONE_OF,
      value: state.communes,
    });
  }

  if (state.niveauxHpe.length > 0) {
    conditions.push({
      id: 'map-niveaux-hpe',
      category: SITES_FILTER_LABELS.NIVEAUX_HPE,
      relation: StatusFilterRelation.IS_ONE_OF,
      value: state.niveauxHpe,
    });
  }

  if (state.surfaceMin != null) {
    conditions.push({
      id: 'map-surface-min',
      category: SITES_SURFACE_FILTER_COLUMN.label,
      relation: NumberFilterRelation.GREATER_THAN_OR_EQUAL,
      value: state.surfaceMin,
      logicalOperator: state.surfaceMax != null ? LogicalOperator.AND : undefined,
    });
  }

  if (state.surfaceMax != null) {
    conditions.push({
      id: 'map-surface-max',
      category: SITES_SURFACE_FILTER_COLUMN.label,
      relation: NumberFilterRelation.LESS_THAN_OR_EQUAL,
      value: state.surfaceMax,
    });
  }

  // TODO: réactiver quand l'API sites exposera l'année de construction
  // if (state.constructionPeriod != null) {
  //   conditions.push({
  //     id: 'map-construction',
  //     category: SITES_FILTER_LABELS.CONSTRUCTION_YEAR,
  //     relation: SelectFilterRelation.EQUALS,
  //     value: state.constructionPeriod,
  //   });
  // }

  return conditions;
}

const INCLUSIVE_RELATIONS = new Set<FilterRelation>([
  StatusFilterRelation.IS_ONE_OF,
  StatusFilterRelation.EQUALS,
  SelectFilterRelation.EQUALS,
  TextFilterRelation.EQUALS,
]);

function isInclusiveRelation(relation: FilterRelation): boolean {
  return INCLUSIVE_RELATIONS.has(relation);
}

function toValues(value: NonNullable<FilterCondition['value']>): string[] {
  return Array.isArray(value) ? value.map(String) : [String(value)];
}

/** Ajoute des valeurs sans doublon : plusieurs conditions d'une même catégorie se cumulent (OU). */
function addValues(
  current: string[],
  value: NonNullable<FilterCondition['value']>,
): string[] {
  return [...new Set([...current, ...toValues(value)])];
}

interface SurfaceRange {
  min: number | null;
  max: number | null;
}

function toSurfaceRange(condition: FilterCondition): SurfaceRange | null {
  const value = Number(condition.value);
  if (condition.value == null || Number.isNaN(value)) return null;
  switch (condition.relation) {
    case NumberFilterRelation.GREATER_THAN:
    case NumberFilterRelation.GREATER_THAN_OR_EQUAL:
      return { min: value, max: null };
    case NumberFilterRelation.LESS_THAN:
    case NumberFilterRelation.LESS_THAN_OR_EQUAL:
      return { min: null, max: value };
    case NumberFilterRelation.EQUALS:
      return { min: value, max: value };
    default:
      return null;
  }
}

function intersectSurfaceRanges(a: SurfaceRange, b: SurfaceRange): SurfaceRange {
  return {
    min: a.min == null ? b.min : b.min == null ? a.min : Math.max(a.min, b.min),
    max: a.max == null ? b.max : b.max == null ? a.max : Math.min(a.max, b.max),
  };
}

function coverSurfaceRanges(a: SurfaceRange, b: SurfaceRange): SurfaceRange {
  return {
    min: a.min == null || b.min == null ? null : Math.min(a.min, b.min),
    max: a.max == null || b.max == null ? null : Math.max(a.max, b.max),
  };
}

export function conditionsToMapFilters(conditions: FilterCondition[]): SitesFiltersState {
  const state: SitesFiltersState = { ...EMPTY_SITES_FILTERS };
  let surface: SurfaceRange | null = null;

  for (const condition of conditions) {
    if (
      condition.category === SITES_FILTER_LABELS.ENERGY_TYPES &&
      isInclusiveRelation(condition.relation) &&
      condition.value != null
    ) {
      state.energyTypes = addValues(state.energyTypes, condition.value);
      continue;
    }

    if (
      (condition.category === SITES_FILTER_LABELS.USAGES ||
        condition.category === 'Usage') &&
      isInclusiveRelation(condition.relation) &&
      condition.value != null
    ) {
      state.usages = addValues(state.usages, condition.value);
      continue;
    }

    if (
      condition.category === SITES_FILTER_LABELS.COMMUNES &&
      isInclusiveRelation(condition.relation) &&
      condition.value != null
    ) {
      state.communes = addValues(state.communes, condition.value);
      continue;
    }

    if (
      condition.category === SITES_FILTER_LABELS.NIVEAUX_HPE &&
      isInclusiveRelation(condition.relation) &&
      condition.value != null
    ) {
      state.niveauxHpe = addValues(state.niveauxHpe, condition.value);
      continue;
    }

    if (
      condition.category === SITES_FILTER_LABELS.SURFACE ||
      condition.category === 'Surface'
    ) {
      const range = toSurfaceRange(condition);
      if (range) {
        surface = !surface
          ? range
          : condition.logicalOperator === LogicalOperator.OR
            ? coverSurfaceRanges(surface, range)
            : intersectSurfaceRanges(surface, range);
      }
      continue;
    }

    // TODO: réactiver quand l'API sites exposera l'année de construction
    // if (
    //   condition.category === SITES_FILTER_LABELS.CONSTRUCTION_YEAR &&
    //   condition.value
    // ) {
    //   state.constructionPeriod = String(condition.value) as ConstructionPeriod;
    // }
  }

  if (surface) {
    state.surfaceMin = surface.min;
    state.surfaceMax = surface.max;
  }
  return state;
}

export function normalizeSitesFilterConditions(
  conditions: FilterCondition[],
): FilterCondition[] {
  return conditions.map((condition) =>
    condition.category === SITES_FILTER_LABELS.SURFACE
      ? { ...condition, category: SITES_SURFACE_FILTER_COLUMN.label }
      : condition,
  );
}

export function countActiveMapFilterCategories(state: SitesFiltersState): number {
  let count = 0;
  if (state.energyTypes.length > 0) {
    count++;
  }
  if (state.usages.length > 0) {
    count++;
  }
  if (state.communes.length > 0) {
    count++;
  }
  if (state.niveauxHpe.length > 0) {
    count++;
  }
  if (state.surfaceMin != null || state.surfaceMax != null) {
    count++;
  }
  // TODO: réactiver quand l'API sites exposera l'année de construction
  // if (state.constructionPeriod != null) {
  //   count++;
  // }
  return count;
}

// TODO: réactiver quand l'API sites exposera l'année de construction
// function matchesConstructionPeriod(
//   year: number | null,
//   period: ConstructionPeriod,
// ): boolean {
//   if (year == null) {
//     return false;
//   }
//
//   switch (period) {
//     case 'before_1948':
//       return year < 1948;
//     case '1948_1970':
//       return year >= 1948 && year < 1970;
//     case '1970_2000':
//       return year >= 1970 && year < 2000;
//     case 'after_2000':
//       return year >= 2000;
//     default:
//       return true;
//   }
// }

export function applySitesFilters(
  rows: SiteTableRow[],
  conditions: FilterCondition[],
  enrichment: SitesFilterEnrichment,
): SiteTableRow[] {
  const mapState = conditionsToMapFilters(conditions);
  const hasMapFilters = countActiveMapFilterCategories(mapState) > 0;

  if (!hasMapFilters) {
    return rows;
  }

  return rows.filter((row) => {
    if (mapState.energyTypes.length > 0) {
      const siteEnergyTypes = enrichment.energyTypesBySiteId.get(row.id) ?? [];
      const hasMatchingEnergy = mapState.energyTypes.some((code) =>
        siteEnergyTypes.includes(code),
      );
      if (!hasMatchingEnergy) {
        return false;
      }
    }

    if (mapState.usages.length > 0) {
      const usage = row.usage != null ? String(row.usage) : '';
      if (!mapState.usages.includes(usage)) {
        return false;
      }
    }

    if (mapState.communes.length > 0 && !mapState.communes.includes(row.commune ?? '')) {
      return false;
    }

    if (
      mapState.niveauxHpe.length > 0 &&
      !mapState.niveauxHpe.includes(row.niveauHpe ?? NiveauHpe.NonRenseigne)
    ) {
      return false;
    }

    if (mapState.surfaceMin != null && row.surface < mapState.surfaceMin) {
      return false;
    }

    if (mapState.surfaceMax != null && row.surface > mapState.surfaceMax) {
      return false;
    }

    // TODO: réactiver quand l'API sites exposera l'année de construction
    // if (mapState.constructionPeriod != null) {
    //   const year = enrichment.constructionYearBySiteId.get(row.id) ?? null;
    //   if (!matchesConstructionPeriod(year, mapState.constructionPeriod)) {
    //     return false;
    //   }
    // }

    return true;
  });
}
