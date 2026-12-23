import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import {
  LIVRAISON_ANNUAL_STATUS,
  LivraisonAnnualResponse,
  LivraisonResponse,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import {
  CHART_YEAR_START,
  emptyLivraisonIconSvg,
  getChartYearStyle,
  svgDataUri,
} from '@features/consommation-pdl/model/chart-year.styles';
import { ComparaisonMensuelleSeries } from '@features/consommation-pdl/model/consommation-pdl.types';
import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { GroupedBarChartSeries } from '@shared/components/grouped-bar-chart/grouped-bar-chart.component';
import { isKwhUnit } from './kwh-equivalence.utils';
import { AnnualRowsContext, ConsommationUtils } from './consommation-pdl.utils';
import { formatShortDate } from './tools';

export const MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS = 3;

export const MAX_VISIBLE_LIVRAISON_MENSUELLE_YEARS_TOOLTIP =
  'Maximum trois années affichées. Masquez-en une pour en ajouter une autre.';

const ALL_MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

const VOLUME_FORMATTER = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 2,
});

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** Année, mois et jour civils. `YYYY-MM-DD` ne passe pas par le fuseau local. */
function calendarDate(value: Date | string): {
  year: number;
  month: number;
  day: number;
} {
  const text = typeof value === 'string' ? value : value.toISOString();
  const match = CALENDAR_DATE.exec(text);
  if (!match) {
    const date = new Date(value);
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function calendarTime(value: Date | string): number {
  const { year, month, day } = calendarDate(value);
  return Date.UTC(year, month - 1, day);
}

function calendarDateInput(value: Date | string): string {
  return typeof value === 'string' ? value : value.toISOString();
}

export interface LivraisonHistoryYear {
  kind: 'year';
  annee: number;
  quantite: number | null;
  energieFinale: number | null;
  detail: string;
}

export interface LivraisonHistoryDelivery {
  kind: 'delivery';
  livraison: LivraisonResponse;
  dateLabel: string;
  quantite: number;
  energieFinale: number | null;
  detail: string;
}

export type LivraisonHistoryRow = LivraisonHistoryYear | LivraisonHistoryDelivery;

export interface LivraisonHistoryOptions {
  unit: string | null | undefined;
  coefficient: number | null | undefined;
  collapsedYears: ReadonlySet<number>;
}

export class LivraisonUtils {
  public static formatVolume(volume: number): string {
    return VOLUME_FORMATTER.format(volume);
  }

  public static detailLabel(item: LivraisonAnnualResponse): string {
    const count = item.nombreLivraisons;
    const noun = count > 1 ? 'livraisons enregistrées' : 'livraison enregistrée';
    if (item.statut === LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR) {
      return `${count} ${noun} (année en cours)`;
    }
    if (item.statut === LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON) {
      return `Aucune livraison enregistrée pour ${item.annee}`;
    }
    return `${count} ${noun}`;
  }

  public static buildComparaisonTitle(energyLabel: string, unit: string): string {
    const energyPart = energyLabel
      ? ` ${ConsommationUtils.withDePreposition(energyLabel)}`
      : '';
    const unitPart = unit ? ` (en ${unit})` : '';
    return `Comparaison de la livraison annuelle${energyPart}${unitPart}`;
  }

  /** Titre du graphique PDL, l'unité est affichée à part (texte ou bascule). */
  public static buildEvolutionTitle(energyLabel: string): string {
    const energyPart = energyLabel
      ? ` ${ConsommationUtils.withDePreposition(energyLabel)}`
      : '';
    return `Évolution des quantités${energyPart} livrées par an en`;
  }

  public static buildComparaisonMensuelleTitle(
    energyLabel: string,
    unit: string,
  ): string {
    const energyPart = energyLabel
      ? ` ${ConsommationUtils.withDePreposition(energyLabel)}`
      : '';
    const unitPart = unit ? ` (en ${unit})` : '';
    return `Comparaison des quantités livrées${energyPart} par mois${unitPart}`;
  }

  public static getDefaultVisibleMensuelleYears(currentYear: number): number[] {
    return [currentYear - 1, currentYear].filter((year) => year >= CHART_YEAR_START);
  }

  public static isSameYearSelection(
    left: readonly number[],
    right: readonly number[],
  ): boolean {
    if (left.length !== right.length) {
      return false;
    }
    const sortedLeft = [...left].sort((a, b) => a - b);
    const sortedRight = [...right].sort((a, b) => a - b);
    return sortedLeft.every((year, index) => year === sortedRight[index]);
  }

  public static buildComparaisonMensuelleSeries(
    items: LivraisonResponse[],
    { currentYear }: { currentYear: number },
  ): ComparaisonMensuelleSeries[] {
    const totalsByYearMonth = new Map<number, Map<number, number>>();

    for (const item of items) {
      const { year, month } = calendarDate(item.dateLivraison);
      let monthMap = totalsByYearMonth.get(year);
      if (!monthMap) {
        monthMap = new Map<number, number>();
        totalsByYearMonth.set(year, monthMap);
      }
      monthMap.set(month, (monthMap.get(month) ?? 0) + item.quantiteLivree);
    }

    const series: ComparaisonMensuelleSeries[] = [];
    for (let year = CHART_YEAR_START; year <= currentYear; year++) {
      const monthMap = totalsByYearMonth.get(year);
      const values = ALL_MONTHS.map((month) => monthMap?.get(month) ?? null);
      series.push({ year, values });
    }

    return series;
  }

  public static toComparaisonMensuelleGroupedBarSeries(
    series: ComparaisonMensuelleSeries[],
    visibleYears: readonly number[],
  ): GroupedBarChartSeries[] {
    const visibleYearSet = new Set(visibleYears);
    return series
      .filter((entry) => visibleYearSet.has(entry.year))
      .map((entry) => ({
        id: String(entry.year),
        name: String(entry.year),
        colorToken: getChartYearStyle(entry.year).colorToken,
        values: entry.values,
      }));
  }

  public static formatComparaisonMensuelleTooltip(
    params: unknown,
    unit: string,
    context: AnnualRowsContext,
    visibleYears: readonly number[],
    alternateLabel?: (year: number, monthIndex: number) => string | null,
  ): string {
    return ConsommationUtils.formatComparaisonMensuelleTooltip(
      params,
      unit,
      context,
      visibleYears,
      LivraisonUtils.formatVolume,
      alternateLabel,
    );
  }

  /**
   * Équivalent kWh d'une quantité livrée.
   * Déjà en kWh : la quantité elle-même. Sans coefficient : `null` (affiché « — »).
   */
  public static energieFinale(
    quantity: number,
    unit: string | null | undefined,
    coefficient: number | null | undefined,
  ): number | null {
    if (isKwhUnit(unit)) {
      return quantity;
    }
    if (typeof coefficient !== 'number') {
      return null;
    }
    return quantity * coefficient;
  }

  public static buildHistoryRows(
    years: readonly LivraisonAnnualResponse[],
    deliveries: readonly LivraisonResponse[],
    options: LivraisonHistoryOptions,
  ): ActeeDataTableDataConfiguration<LivraisonHistoryRow>[] {
    const deliveriesByYear = LivraisonUtils.groupDeliveriesByYear(deliveries);
    const yearsByAnnee = new Map(years.map((year) => [year.annee, year]));
    for (const [annee, group] of deliveriesByYear) {
      if (!yearsByAnnee.has(annee)) {
        yearsByAnnee.set(annee, LivraisonUtils.syntheticYear(annee, group));
      }
    }

    const rows: ActeeDataTableDataConfiguration<LivraisonHistoryRow>[] = [];
    const orderedYears = [...yearsByAnnee.values()].sort((a, b) => b.annee - a.annee);
    for (const year of orderedYears) {
      const group = deliveriesByYear.get(year.annee) ?? [];
      const empty = LivraisonUtils.isEmptyHistoryYear(year, group);
      const expanded = !empty && !options.collapsedYears.has(year.annee);
      rows.push({
        id: `year-${year.annee}`,
        isExpanded: expanded,
        canExpand: !empty,
        isGroup: !empty,
        data: {
          kind: 'year',
          annee: year.annee,
          quantite: empty ? null : year.quantite,
          energieFinale: empty
            ? null
            : LivraisonUtils.energieFinale(
                year.quantite,
                options.unit,
                options.coefficient,
              ),
          detail: LivraisonUtils.detailLabel(year),
        },
      });
      if (!expanded) {
        continue;
      }
      for (const delivery of group) {
        rows.push({
          id: delivery.id,
          isSubRow: true,
          data: {
            kind: 'delivery',
            livraison: delivery,
            dateLabel:
              formatShortDate(calendarDateInput(delivery.dateLivraison), 'UTC') ?? '',
            quantite: delivery.quantiteLivree,
            energieFinale: LivraisonUtils.energieFinale(
              delivery.quantiteLivree,
              options.unit,
              options.coefficient,
            ),
            detail: `Saisi le ${
              formatShortDate(calendarDateInput(delivery.createdAt)) ?? ''
            }`,
          },
        });
      }
    }
    return rows;
  }

  public static toAnnualChartData(
    items: readonly LivraisonAnnualResponse[],
  ): ComboChartData[] {
    return [...items]
      .sort((a, b) => a.annee - b.annee)
      .map((item) => ({
        category: String(item.annee),
        barSerie: item.quantite,
        lineSerie: 0,
        barItemColor: getChartYearStyle(item.annee).colorToken,
      }));
  }

  public static toAnnualChartCategoryEmpties(
    items: readonly LivraisonAnnualResponse[],
  ): string[] {
    return items
      .filter((item) => item.statut === LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON)
      .map((item) => String(item.annee));
  }

  public static formatAnnualChartTooltip(
    params: unknown,
    items: readonly LivraisonAnnualResponse[],
    unit: string,
    alternateLabel?: (item: LivraisonAnnualResponse) => string | null,
  ): string {
    const series = params as { name?: string; seriesIndex?: number; value?: unknown }[];
    const bar = series.find((entry) => entry.seriesIndex === 0);
    if (!bar?.name) {
      return '';
    }

    const year = Number(bar.name);
    const item = items.find((entry) => entry.annee === year);
    if (!item) {
      return '';
    }

    const barColor = LivraisonUtils.cssToken(getChartYearStyle(year).colorToken);
    const tokens = {
      textPrimary: LivraisonUtils.cssToken('text-primary'),
      textContrast: LivraisonUtils.cssToken('text-contrast'),
      surfaceEmpty: LivraisonUtils.cssToken('surface-background-empty') || '#fff',
    };

    if (item.statut === LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON) {
      return LivraisonUtils.buildEmptyYearTooltipHtml(year, barColor, tokens);
    }

    return ConsommationUtils.buildTooltipHtml(
      year,
      Number(bar.value),
      unit,
      null,
      barColor,
      {
        textPrimary: tokens.textPrimary,
        textContrast: tokens.textContrast,
        error85: '',
        warning75: '',
      },
      {
        formatValue: LivraisonUtils.formatVolume,
        secondary: alternateLabel?.(item) ?? undefined,
      },
    );
  }

  private static groupDeliveriesByYear(
    deliveries: readonly LivraisonResponse[],
  ): Map<number, LivraisonResponse[]> {
    const deliveriesByYear = new Map<number, LivraisonResponse[]>();
    for (const delivery of deliveries) {
      const year = calendarDate(delivery.dateLivraison).year;
      const group = deliveriesByYear.get(year);
      if (group) {
        group.push(delivery);
      } else {
        deliveriesByYear.set(year, [delivery]);
      }
    }
    for (const group of deliveriesByYear.values()) {
      group.sort((a, b) => calendarTime(b.dateLivraison) - calendarTime(a.dateLivraison));
    }
    return deliveriesByYear;
  }

  private static isEmptyHistoryYear(
    year: LivraisonAnnualResponse,
    deliveries: readonly LivraisonResponse[],
  ): boolean {
    return (
      deliveries.length === 0 &&
      (year.statut === LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON ||
        year.nombreLivraisons === 0)
    );
  }

  private static syntheticYear(
    annee: number,
    deliveries: readonly LivraisonResponse[],
  ): LivraisonAnnualResponse {
    return {
      annee,
      quantite: deliveries.reduce((sum, delivery) => sum + delivery.quantiteLivree, 0),
      nombreLivraisons: deliveries.length,
      statut:
        annee === new Date().getFullYear()
          ? LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR
          : LIVRAISON_ANNUAL_STATUS.FILLED,
    };
  }

  private static buildEmptyYearTooltipHtml(
    year: number,
    barColor: string,
    tokens: { textPrimary: string; textContrast: string; surfaceEmpty: string },
  ): string {
    const markerUri = svgDataUri(getChartYearStyle(year).marker(barColor));
    const emptyIconUri = svgDataUri(emptyLivraisonIconSvg(tokens.textPrimary));
    const badgeBackground = `linear-gradient(rgba(37,37,37,0.1), rgba(37,37,37,0.1)), ${tokens.surfaceEmpty}`;

    return `<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">
<div style="display:flex;align-items:center;gap:4px;">
<img src="${markerUri}" width="12" height="12" alt="" />
<span style="font-family:Marianne,sans-serif;font-weight:700;font-size:12px;line-height:1.4;color:${tokens.textContrast};">${year}</span>
</div>
<div style="display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:4px 8px;background:${badgeBackground};border:1px solid rgba(37,37,37,0.1);border-radius:4px;">
<img src="${emptyIconUri}" width="16" height="16" alt="" />
<span style="font-family:Marianne,sans-serif;font-weight:500;font-size:12px;line-height:1.4;color:${tokens.textPrimary};">Aucune livraison</span>
</div>
<span style="font-family:Marianne,sans-serif;font-weight:400;font-size:12px;line-height:1.4;color:${tokens.textContrast};">Voir l'historique des livraisons annuelles.</span>
</div>`;
  }

  private static cssToken(token: string): string {
    return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
  }
}
