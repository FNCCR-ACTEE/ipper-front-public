import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import {
  CONSOMMATION_ANNUAL_STATUS,
  ConsommationAnnualResponse,
  ConsommationAnnualStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import {
  LIVRAISON_ANNUAL_STATUS,
  LivraisonAnnualResponse,
  LivraisonAnnualStatus,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import { HISTORY_TYPE } from '@domains/pdls/models/history-type.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import {
  getPdlHistoryType,
  getPdlSiteAffectationPercentage,
  isWaterMeter,
  sortByTypeEnergie,
} from '@domains/pdls/pdls.utils';
import { ChartQuantityUnit } from '@features/consommation-pdl/model/chart-quantity-unit';
import {
  CHART_YEAR_START,
  getChartYearStyle,
} from '@features/consommation-pdl/model/chart-year.styles';
import { ComparaisonMensuelleSeries } from '@features/consommation-pdl/model/consommation-pdl.types';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import {
  displayUnit,
  equivalenceUnit,
  GAZ_NATUREL,
  isEquivalenceExcluded,
  isKwhUnit,
  KWH_CONVERSION_IMPOSSIBLE_HINT,
  kwhEquivalenceTooltip,
} from '@shared/tools/kwh-equivalence.utils';
import { ConsommationEauSiteAnnee } from '@domains/consommations-site/consommations-site.model';
import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { ObjectValues } from '@shared/tools/tools';

const ALL_MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
const FALLBACK_ENERGY_ICON = 'electricty' as const;

/** Phrase sous le nom du site quand un PDL de l'énergie n'est pas affecté à 100 %. */
export const SITE_ALLOCATED_SHARE_SENTENCE =
  'Ce site contient des PDL rattachés à d’autres sites. Les données ci-dessous représentent la part de consommation affectée à ce site.';

const CONSOMMATION_STATUS_PRIORITY: readonly ConsommationAnnualStatus[] = [
  CONSOMMATION_ANNUAL_STATUS.CONFLICT,
  CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
  CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
  CONSOMMATION_ANNUAL_STATUS.FILLED,
];

const LIVRAISON_STATUS_PRIORITY: readonly LivraisonAnnualStatus[] = [
  LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR,
  LIVRAISON_ANNUAL_STATUS.FILLED,
  LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON,
];

export interface ConsommationSiteTab {
  id: string;
  typeEnergie: string;
  energyLabel: string;
  /** Nom de l'énergie, sans unité. */
  label: string;
  iconName: IconEnergyName;
  isLivraison: boolean;
  isWater: boolean;
  pdls: PointDeLivraison[];
}

export type SiteChartQuantityKind = 'native' | 'converted' | 'forced-kwh';

export interface SiteChartUnitOption {
  value: ChartQuantityUnit;
  label: string;
  disabled: boolean;
  disabledHint?: string;
}

/** Affichage du graphique d'une énergie du site (unité saisie, kWh, ou kWh forcé). */
export interface SiteEnergyChart {
  kind: SiteChartQuantityKind;
  showSwitch: boolean;
  canSelectKwh: boolean;
  unitLabel: string;
  nativeUnitLabel: string;
  convertedUnitLabel: string;
  coefficient: number | null | undefined;
  tooltip: string | null;
  options: SiteChartUnitOption[];
}

export function resolveUnitLabel(
  typeEnergie: TypeEnergie | undefined,
  unit: string,
): string {
  return typeEnergie?.units.find((option) => option.value === unit)?.label ?? unit;
}

export function siteAffectationRate(pdl: PointDeLivraison, siteId: string): number {
  return getPdlSiteAffectationPercentage(pdl, siteId) ?? 0;
}

export function isDedicatedSiteRate(percentage: number): boolean {
  return percentage >= 100;
}

export function hasPartialSiteAllocation(percentages: readonly number[]): boolean {
  return percentages.some((percentage) => !isDedicatedSiteRate(percentage));
}

/** Séries mensuelles à partir des quantités déjà proratisées par l’API site. */
export function buildSiteMonthlySeries(
  points: readonly { annee: number; mois: number; quantite: number }[],
  currentYear: number,
): ComparaisonMensuelleSeries[] {
  const totalsByYearMonth = new Map<number, Map<number, number>>();

  for (const point of points) {
    let monthMap = totalsByYearMonth.get(point.annee);
    if (!monthMap) {
      monthMap = new Map<number, number>();
      totalsByYearMonth.set(point.annee, monthMap);
    }
    monthMap.set(point.mois, (monthMap.get(point.mois) ?? 0) + point.quantite);
  }

  const series: ComparaisonMensuelleSeries[] = [];
  for (let year = CHART_YEAR_START; year <= currentYear; year++) {
    const monthMap = totalsByYearMonth.get(year);
    series.push({
      year,
      values: ALL_MONTHS.map((month) => monthMap?.get(month) ?? null),
    });
  }
  return series;
}

function sumNullable(values: readonly (number | null)[]): number | null {
  const present = values.filter((value): value is number => value !== null);
  if (present.length === 0) {
    return null;
  }
  return present.reduce((total, value) => total + value, 0);
}

export function sumMonthlySeries(
  groups: readonly (readonly ComparaisonMensuelleSeries[])[],
): ComparaisonMensuelleSeries[] {
  const years = new Set<number>();
  for (const group of groups) {
    for (const series of group) {
      years.add(series.year);
    }
  }

  return [...years]
    .sort((left, right) => left - right)
    .map((year) => ({
      year,
      values: Array.from({ length: 12 }, (_, monthIndex) =>
        sumNullable(
          groups.map((group) => {
            const series = group.find((entry) => entry.year === year);
            return series?.values[monthIndex] ?? null;
          }),
        ),
      ),
    }));
}

export function sumProratedConsommationAnnual(
  groups: readonly (readonly ConsommationAnnualResponse[])[],
): ConsommationAnnualResponse[] {
  const byYear = new Map<number, ConsommationAnnualResponse[]>();
  for (const group of groups) {
    for (const item of group) {
      const current = byYear.get(item.annee) ?? [];
      current.push(item);
      byYear.set(item.annee, current);
    }
  }

  return [...byYear.entries()]
    .sort(([left], [right]) => left - right)
    .map(([annee, items]) => ({
      annee,
      quantite: items.reduce((total, item) => total + item.quantite, 0),
      statut: mergeConsommationAnnualStatus(items.map((item) => item.statut)),
      moisManquants: [...new Set(items.flatMap((item) => item.moisManquants))],
      moisEnConflit: [...new Set(items.flatMap((item) => item.moisEnConflit))],
    }));
}

export function sumProratedLivraisonAnnual(
  groups: readonly (readonly LivraisonAnnualResponse[])[],
): LivraisonAnnualResponse[] {
  const byYear = new Map<number, LivraisonAnnualResponse[]>();
  for (const group of groups) {
    for (const item of group) {
      const current = byYear.get(item.annee) ?? [];
      current.push(item);
      byYear.set(item.annee, current);
    }
  }

  return [...byYear.entries()]
    .sort(([left], [right]) => left - right)
    .map(([annee, items]) => ({
      annee,
      quantite: items.reduce((total, item) => total + item.quantite, 0),
      nombreLivraisons: items.reduce((total, item) => total + item.nombreLivraisons, 0),
      statut: mergeLivraisonAnnualStatus(items.map((item) => item.statut)),
    }));
}

export function buildSiteChartTitlePrefix(energyLabel: string, monthly: boolean): string {
  const period = monthly ? 'mensuelle' : 'annuelle';
  const energy = energyLabel
    ? ` ${ConsommationUtils.withDePreposition(energyLabel)}`
    : '';
  return `Consommation ${period}${energy} en`;
}

export function scaleSiteMonthlySeries(
  series: readonly ComparaisonMensuelleSeries[],
  factor: number,
): ComparaisonMensuelleSeries[] {
  if (factor === 1) {
    return [...series];
  }
  return series.map((entry) => ({
    year: entry.year,
    values: entry.values.map((value) => (value === null ? null : value * factor)),
  }));
}

/**
 * Facteur appliqué à un PDL pour l'unité affichée.
 * Déjà en kWh (hors gaz PCS → PCI) : 1. Facteur absent ou référentiel
 * indisponible : 0, pour ne pas additionner l'unité saisie aux kWh.
 * Ces PDL sont signalés par `isSitePdlExcludedFromKwh`.
 */
export function siteQuantityFactor(
  pdl: { typeEnergie: string; unit: string },
  coefficient: number | null | undefined,
  kind: SiteChartQuantityKind,
): number {
  if (kind === 'native') {
    return 1;
  }
  if (isKwhUnit(pdl.unit) && pdl.typeEnergie !== GAZ_NATUREL) {
    return 1;
  }
  return typeof coefficient === 'number' ? coefficient : 0;
}

/**
 * PDL retiré du total kWh parce que son facteur n'est pas un nombre.
 * `null` : l'arrêté ne donne aucun facteur. `undefined` : le référentiel
 * charge encore ou l'appel a échoué. Dans les deux cas le total serait
 * partiel si on l'omettait sans le dire.
 * Un PDL déjà en kWh (hors gaz PCS → PCI) n'est pas concerné.
 */
export function isSitePdlExcludedFromKwh(
  pdl: { typeEnergie: string; unit: string },
  coefficient: number | null | undefined,
  kind: SiteChartQuantityKind,
): boolean {
  if (kind === 'native' || coefficient != null) {
    return false;
  }
  return !(isKwhUnit(pdl.unit) && pdl.typeEnergie !== GAZ_NATUREL);
}

export function siteKwhExclusionMessage(excludedCount: number): string | null {
  if (excludedCount <= 0) {
    return null;
  }
  if (excludedCount === 1) {
    return '1 PDL exclu faute de coefficient';
  }
  return `${excludedCount} PDL exclus faute de coefficient`;
}

export function resolveSiteEnergyChart(input: {
  typeEnergie: string;
  energyLabel: string;
  isLivraison: boolean;
  units: readonly string[];
  selected: ChartQuantityUnit;
  coefficient: number | null | undefined;
  nativeUnitLabel: string;
}): SiteEnergyChart {
  if (input.units.length !== 1) {
    const forcedUnit =
      input.units.length > 1 ? equivalenceUnit(input.typeEnergie, 'kwh') : '';
    return {
      kind: input.units.length > 1 ? 'forced-kwh' : 'native',
      showSwitch: false,
      canSelectKwh: false,
      unitLabel: forcedUnit,
      nativeUnitLabel: input.nativeUnitLabel,
      convertedUnitLabel: forcedUnit || 'kWh',
      coefficient: undefined,
      tooltip: null,
      options: [],
    };
  }

  const unit = input.units[0];
  const isGaz = input.typeEnergie === GAZ_NATUREL && isKwhUnit(unit);
  const alreadyKwh = isKwhUnit(unit);
  const nativeUnitLabel = isGaz
    ? displayUnit(input.typeEnergie, unit)
    : input.nativeUnitLabel;
  const convertedUnitLabel = equivalenceUnit(input.typeEnergie, unit);
  const equivalenceExcluded = isEquivalenceExcluded(
    input.typeEnergie,
    unit,
    input.isLivraison,
  );
  const showSwitch = !equivalenceExcluded && (isGaz || !alreadyKwh);
  const canSelectKwh = showSwitch && typeof input.coefficient === 'number';
  const identityKwh =
    alreadyKwh && input.coefficient === 1 && input.typeEnergie !== GAZ_NATUREL;
  const showCoefficient =
    typeof input.coefficient === 'number' && !equivalenceExcluded && !identityKwh;
  const kind: SiteChartQuantityKind =
    canSelectKwh && input.selected === 'kwh' ? 'converted' : 'native';

  return {
    kind,
    showSwitch,
    canSelectKwh,
    unitLabel: kind === 'converted' ? convertedUnitLabel : nativeUnitLabel,
    nativeUnitLabel,
    convertedUnitLabel,
    coefficient: input.coefficient,
    tooltip:
      showCoefficient && typeof input.coefficient === 'number'
        ? kwhEquivalenceTooltip(
            input.typeEnergie,
            unit,
            input.coefficient,
            input.energyLabel,
          )
        : null,
    options: showSwitch
      ? [
          { value: 'native', label: nativeUnitLabel, disabled: false },
          {
            value: 'kwh',
            label: convertedUnitLabel,
            disabled: !canSelectKwh,
            disabledHint:
              input.coefficient === null ? KWH_CONVERSION_IMPOSSIBLE_HINT : undefined,
          },
        ]
      : [],
  };
}

export function sumProratedWaterAnnual(
  groups: readonly (readonly ConsommationEauSiteAnnee[])[],
): ConsommationEauSiteAnnee[] {
  const byYear = new Map<number, (number | null)[]>();
  for (const group of groups) {
    for (const item of group) {
      const current = byYear.get(item.annee) ?? [];
      current.push(item.volume);
      byYear.set(item.annee, current);
    }
  }

  return [...byYear.entries()]
    .sort(([left], [right]) => left - right)
    .map(([annee, volumes]) => ({ annee, volume: sumNullable(volumes) }));
}

export const SITE_CHART_EMPTY_STATE = {
  CONSOMMATION: 'consommation',
  LIVRAISON: 'livraison',
  WATER: 'water',
} as const;

export type SiteChartEmptyState = ObjectValues<typeof SITE_CHART_EMPTY_STATE>;

export function resolveSiteChartEmptyState(
  tab: Pick<ConsommationSiteTab, 'isWater' | 'isLivraison'> | null,
  hasEnteredData: boolean,
): SiteChartEmptyState | null {
  if (!tab || hasEnteredData) {
    return null;
  }
  if (tab.isWater) {
    return SITE_CHART_EMPTY_STATE.WATER;
  }
  return tab.isLivraison
    ? SITE_CHART_EMPTY_STATE.LIVRAISON
    : SITE_CHART_EMPTY_STATE.CONSOMMATION;
}

export function toWaterAnnualChartData(
  items: readonly ConsommationEauSiteAnnee[],
): ComboChartData[] {
  return [...items]
    .sort((left, right) => left.annee - right.annee)
    .map((item) => ({
      category: String(item.annee),
      barSerie: item.volume ?? 0,
      lineSerie: 0,
      barItemColor: getChartYearStyle(item.annee).colorToken,
    }));
}

export function toWaterAnnualChartCategoryEmpties(
  items: readonly ConsommationEauSiteAnnee[],
): string[] {
  return items.filter((item) => item.volume === null).map((item) => String(item.annee));
}

export function formatWaterAnnualChartTooltip(
  params: unknown,
  items: readonly ConsommationEauSiteAnnee[],
  unit: string,
): string {
  const series = params as { name?: string; seriesIndex?: number }[];
  const bar = series.find((entry) => entry.seriesIndex === 0);
  if (!bar?.name) {
    return '';
  }
  const year = Number(bar.name);
  const volume = items.find((entry) => entry.annee === year)?.volume ?? null;
  if (volume === null) {
    return '';
  }
  return ConsommationUtils.buildTooltipHtml(
    year,
    volume,
    unit,
    null,
    cssToken(getChartYearStyle(year).colorToken),
    {
      textPrimary: cssToken('text-primary'),
      textContrast: cssToken('text-contrast'),
      error85: '',
      warning75: '',
    },
  );
}

function cssToken(token: string): string {
  return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
}

export function buildConsommationSiteTabs(
  pdls: readonly PointDeLivraison[],
  typeEnergies: readonly TypeEnergie[],
): ConsommationSiteTab[] {
  const groups = new Map<string, PointDeLivraison[]>();

  for (const pdl of pdls) {
    const current = groups.get(pdl.typeEnergie) ?? [];
    current.push(pdl);
    groups.set(pdl.typeEnergie, current);
  }

  const tabs = [...groups.entries()].map(([typeEnergieCode, groupPdls]) => {
    const typeEnergie = typeEnergies.find((energy) => energy.code === typeEnergieCode);
    const energyLabel = typeEnergie?.label ?? typeEnergieCode;
    const isWater = isWaterMeter(typeEnergie);
    const isLivraison =
      !isWater &&
      getPdlHistoryType(
        typeEnergie?.typeReseau ?? TYPE_DISTRIBUTION.HORS_RESEAU,
        false,
      ) === HISTORY_TYPE.LIVRAISON;

    return {
      id: typeEnergieCode,
      typeEnergie: typeEnergieCode,
      energyLabel,
      label: energyLabel,
      iconName: typeEnergie?.iconName ?? FALLBACK_ENERGY_ICON,
      isLivraison,
      isWater,
      pdls: [...groupPdls].sort((left, right) =>
        left.pdlIdentifier.localeCompare(right.pdlIdentifier, 'fr'),
      ),
    };
  });

  return tabs.sort(
    (left, right) =>
      Number(left.isWater) - Number(right.isWater) ||
      sortByTypeEnergie(left.typeEnergie, right.typeEnergie),
  );
}

function mergeConsommationAnnualStatus(
  statuses: readonly ConsommationAnnualStatus[],
): ConsommationAnnualStatus {
  for (const status of CONSOMMATION_STATUS_PRIORITY) {
    if (statuses.includes(status)) {
      return status;
    }
  }
  return CONSOMMATION_ANNUAL_STATUS.FILLED;
}

function mergeLivraisonAnnualStatus(
  statuses: readonly LivraisonAnnualStatus[],
): LivraisonAnnualStatus {
  for (const status of LIVRAISON_STATUS_PRIORITY) {
    if (statuses.includes(status)) {
      return status;
    }
  }
  return LIVRAISON_ANNUAL_STATUS.FILLED;
}
