import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import {
  CONSOMMATION_ANNUAL_STATUS,
  ConsommationAnnualResponse,
  ConsommationAnnualStatus,
  ConsommationResponse,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { MONTH_OPTIONS } from '@domains/consommations-pdl/consommations-pdl.utils';
import {
  CHART_YEAR_START,
  getChartYearMarkerDataUri,
  getChartYearStyle,
  pendingWarningCircleSvg,
  svgDataUri,
  warningTriangleSvg,
} from '@features/consommation-pdl/model/chart-year.styles';
import {
  ComparaisonMensuelleSeries,
  ConsommationAnnualStatusTag,
} from '@features/consommation-pdl/model/consommation-pdl.types';
import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { LineChartSeries } from '@shared/components/line-chart/line-chart.component';

export interface AnnualRowsContext {
  currentYear: number;
  currentMonth: number;
}

export interface TooltipThemeTokens {
  textPrimary: string;
  textContrast: string;
  error85: string;
  warning75: string;
}

const CONSOMMATION_FORMATTER = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
});

const ALL_MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

const COMPARAISON_MENSUELLE_MONTH_LABELS = [
  'janv.',
  'févr.',
  'mars',
  'avril',
  'mai',
  'juin',
  'juill.',
  'aout',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
] as const;

const LEADING_VOWEL = /^[aeiouyàâäéèêëïîôöùûüh]/i;

const STATUS_CONFIG: Record<ConsommationAnnualStatus, ConsommationAnnualStatusTag> = {
  [CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR]: {
    label: 'En cours',
    color: 'var(--neutral-alpha-10)',
    icon: 'time',
    tooltip: null,
  },
  [CONSOMMATION_ANNUAL_STATUS.FILLED]: {
    label: 'Complète',
    color: 'var(--signal-success-alpha-20)',
    icon: 'checkmark',
    tooltip: null,
  },
  [CONSOMMATION_ANNUAL_STATUS.MISSING_DATA]: {
    label: 'Données manquantes',
    color: 'var(--signal-error-85)',
    icon: 'warning-triangle',
    tooltip: null,
  },
  [CONSOMMATION_ANNUAL_STATUS.CONFLICT]: {
    label: 'Conflit',
    color: 'var(--signal-warning-75)',
    icon: 'warning-round',
    tooltip:
      "Voir l'historique des consommations en vue mensuelle pour plus de détails " +
      'et pour résoudre le(s) conflit(s).',
  },
};

export class ConsommationUtils {
  public static formatConsommation(consommation: number): string {
    return CONSOMMATION_FORMATTER.format(consommation);
  }

  public static statusTag(statut: ConsommationAnnualStatus): ConsommationAnnualStatusTag {
    return STATUS_CONFIG[statut];
  }

  public static currentMonth(now = new Date()): number {
    return now.getMonth() + 1;
  }

  /**
   * L'API laisse l'année courante « en cours » même si des mois déjà écoulés
   * n'ont pas de donnée. Ces mois-là sont des données manquantes. Le mois
   * courant, lui, reste en cours.
   */
  public static resolveAnnualStatus(
    item: ConsommationAnnualResponse,
    currentMonth = ConsommationUtils.currentMonth(),
  ): ConsommationAnnualResponse {
    if (item.statut !== CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR) {
      return item;
    }
    const pastMissingMonths = item.moisManquants.filter((month) => month < currentMonth);
    if (pastMissingMonths.length === 0) {
      return item;
    }
    return {
      ...item,
      statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
      moisManquants: pastMissingMonths,
    };
  }

  public static detailLabel(
    item: ConsommationAnnualResponse,
    distributor: string,
  ): string {
    switch (item.statut) {
      case CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR: {
        const months = ConsommationUtils.monthNames(item.moisManquants);
        return months ? `${months} sont à remplir` : 'Aucun mois restant dans l’année';
      }
      case CONSOMMATION_ANNUAL_STATUS.MISSING_DATA: {
        const months = ConsommationUtils.monthNames(item.moisManquants);
        return months ? `${months} : données manquantes` : 'Données manquantes';
      }
      case CONSOMMATION_ANNUAL_STATUS.CONFLICT: {
        const months = ConsommationUtils.monthNames(item.moisEnConflit);
        return months ? `${months} : conflit ${distributor}` : `Conflit ${distributor}`;
      }
      case CONSOMMATION_ANNUAL_STATUS.FILLED:
        return '-';
    }
  }

  public static getMonthLabel(mois: number): string {
    return MONTH_OPTIONS.find((option) => option.value === mois)?.label ?? '';
  }

  public static monthNames(months: readonly number[]): string {
    const labels = months
      .map((mois) => ConsommationUtils.getMonthLabel(mois))
      .filter((label) => label !== '');

    if (labels.length <= 1) {
      return labels.join('');
    }

    return `${labels.slice(0, -1).join(', ')} et ${labels[labels.length - 1]}`;
  }

  public static withDePreposition(label: string): string {
    const lowered = `${label.charAt(0).toLocaleLowerCase('fr-FR')}${label.slice(1)}`;
    return LEADING_VOWEL.test(lowered) ? `d'${lowered}` : `de ${lowered}`;
  }

  public static buildComparaisonTitle(energyLabel: string, unit: string): string {
    const energyPart = energyLabel
      ? ` ${ConsommationUtils.withDePreposition(energyLabel)}`
      : '';
    const unitPart = unit ? ` (en ${unit})` : '';
    return `Comparaison de la consommation annuelle${energyPart}${unitPart}`;
  }

  public static buildComparaisonMensuelleTitle(energyLabel: string): string {
    const energyPart = energyLabel
      ? ` ${ConsommationUtils.withDePreposition(energyLabel)}`
      : '';
    return `Comparaison de la consommation mensuelle${energyPart} par année`;
  }

  public static getComparaisonMensuelleCategories(): readonly string[] {
    return COMPARAISON_MENSUELLE_MONTH_LABELS;
  }

  public static getDefaultVisibleComparaisonYears(currentYear: number): number[] {
    return [currentYear - 2, currentYear - 1, currentYear].filter(
      (year) => year >= CHART_YEAR_START,
    );
  }

  public static buildComparaisonMensuelleSeries(
    items: ConsommationResponse[],
    { currentYear }: { currentYear: number },
    quantityOf: (item: ConsommationResponse) => number | null = (item) =>
      item.consommationFinale,
  ): ComparaisonMensuelleSeries[] {
    const totalsByYearMonth = new Map<number, Map<number, number>>();

    for (const item of items) {
      const value = quantityOf(item);
      if (value === null) {
        continue;
      }
      let monthMap = totalsByYearMonth.get(item.annee);
      if (!monthMap) {
        monthMap = new Map<number, number>();
        totalsByYearMonth.set(item.annee, monthMap);
      }
      monthMap.set(item.mois, (monthMap.get(item.mois) ?? 0) + value);
    }

    const series: ComparaisonMensuelleSeries[] = [];
    for (let year = CHART_YEAR_START; year <= currentYear; year++) {
      const monthMap = totalsByYearMonth.get(year);
      const values = ALL_MONTHS.map((month) => monthMap?.get(month) ?? null);
      series.push({ year, values });
    }

    return series;
  }

  public static toComparaisonMensuelleLineChartSeries(
    series: ComparaisonMensuelleSeries[],
    visibleYears: readonly number[],
  ): LineChartSeries[] {
    const visibleYearSet = new Set(visibleYears);
    return series
      .filter((entry) => visibleYearSet.has(entry.year))
      .map((entry) => {
        const colorToken = getChartYearStyle(entry.year).colorToken;
        const color = ConsommationUtils.cssToken(colorToken);
        return {
          id: String(entry.year),
          name: String(entry.year),
          colorToken,
          values: entry.values,
          symbolUri: getChartYearMarkerDataUri(entry.year, color),
        };
      });
  }

  public static formatComparaisonMensuelleTooltip(
    params: unknown,
    unit: string,
    context: AnnualRowsContext,
    visibleYears: readonly number[],
    formatValue: (value: number) => string = ConsommationUtils.formatConsommation,
    alternateLabel?: (year: number, monthIndex: number) => string | null,
  ): string {
    const items = params as {
      axisValue?: string;
      seriesName?: string;
      value?: number | null;
    }[];
    const monthLabel = items[0]?.axisValue;
    if (!monthLabel) {
      return '';
    }

    const monthIndex = COMPARAISON_MENSUELLE_MONTH_LABELS.indexOf(
      monthLabel as (typeof COMPARAISON_MENSUELLE_MONTH_LABELS)[number],
    );
    if (monthIndex === -1) {
      return '';
    }

    const month = monthIndex + 1;
    const monthTitle = ConsommationUtils.getMonthLabel(month);
    const tokens = {
      textPrimary: ConsommationUtils.cssToken('text-primary'),
      textContrast: ConsommationUtils.cssToken('text-contrast'),
    };

    const valueByYear = new Map<number, number | null>();
    for (const item of items) {
      if (item.seriesName) {
        valueByYear.set(Number(item.seriesName), item.value ?? null);
      }
    }

    const visibleEntries = [...visibleYears]
      .sort((a, b) => b - a)
      .map((year) => ({ year, value: valueByYear.get(year) ?? null }));

    const body = visibleEntries
      .map(({ year, value }) => {
        const color = ConsommationUtils.cssToken(getChartYearStyle(year).colorToken);
        const markerUri = svgDataUri(getChartYearStyle(year).marker(color));
        const label = ConsommationUtils.formatComparaisonMensuelleSeriesLabel(
          year,
          value,
          unit,
          month,
          context,
          formatValue,
        );
        const alternate =
          value === null ? null : (alternateLabel?.(year, monthIndex) ?? null);
        const text = alternate ? `${label} (${alternate})` : label;
        return `<div style="display:flex;align-items:center;gap:4px;">
<img src="${markerUri}" width="12" height="12" alt="" />
<span style="font-family:Marianne,sans-serif;font-weight:700;font-size:12px;line-height:1.4;color:${tokens.textContrast};">${text}</span>
</div>`;
      })
      .join('');

    return `<div style="display:flex;flex-direction:column;gap:12px;align-items:flex-start;">
<span style="font-family:Marianne,sans-serif;font-weight:500;font-size:12px;line-height:1.4;color:${tokens.textContrast};">${monthTitle}</span>
<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">${body}</div>
</div>`;
  }

  public static formatComparaisonMensuelleSeriesLabel(
    year: number,
    value: number | null,
    unit: string,
    month: number,
    { currentYear, currentMonth }: AnnualRowsContext,
    formatValue: (value: number) => string = ConsommationUtils.formatConsommation,
  ): string {
    if (value === null) {
      if (year === currentYear && month >= currentMonth) {
        return `${year} : année en cours`;
      }
      return `${year} : pas de données`;
    }

    return `${year} : ${formatValue(value)} ${unit}`;
  }

  public static isMissingDataStatus(statut: ConsommationAnnualStatus): boolean {
    return statut === CONSOMMATION_ANNUAL_STATUS.MISSING_DATA;
  }

  public static toAnnualTableRows(
    items: readonly ConsommationAnnualResponse[],
    currentMonth = ConsommationUtils.currentMonth(),
  ): ActeeDataTableDataConfiguration<ConsommationAnnualResponse>[] {
    return [...items]
      .sort((a, b) => b.annee - a.annee)
      .map((item) => ({
        id: String(item.annee),
        data: ConsommationUtils.resolveAnnualStatus(item, currentMonth),
      }));
  }

  public static toAnnualChartData(
    items: readonly ConsommationAnnualResponse[],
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

  public static toAnnualChartCategoryAlerts(
    items: readonly ConsommationAnnualResponse[],
    currentMonth = ConsommationUtils.currentMonth(),
  ): string[] {
    return items
      .filter((item) =>
        ConsommationUtils.isMissingDataStatus(
          ConsommationUtils.resolveAnnualStatus(item, currentMonth).statut,
        ),
      )
      .map((item) => String(item.annee));
  }

  public static toAnnualChartCategoryConflicts(
    items: readonly ConsommationAnnualResponse[],
  ): string[] {
    return items
      .filter((item) => item.statut === CONSOMMATION_ANNUAL_STATUS.CONFLICT)
      .map((item) => String(item.annee));
  }

  public static formatAnnualChartTooltip(
    params: unknown,
    items: readonly ConsommationAnnualResponse[],
    unit: string,
    currentMonth = ConsommationUtils.currentMonth(),
    alternateLabel?: (item: ConsommationAnnualResponse) => string | null,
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

    return ConsommationUtils.buildTooltipHtml(
      year,
      Number(bar.value),
      unit,
      ConsommationUtils.resolveAnnualStatus(item, currentMonth).statut,
      ConsommationUtils.cssToken(getChartYearStyle(year).colorToken),
      {
        textPrimary: ConsommationUtils.cssToken('text-primary'),
        textContrast: ConsommationUtils.cssToken('text-contrast'),
        error85: ConsommationUtils.cssToken('signal-error-85'),
        warning75: ConsommationUtils.cssToken('signal-warning-75'),
      },
      {
        secondary: alternateLabel?.(item) ?? undefined,
      },
    );
  }

  public static buildTooltipHtml(
    year: number,
    value: number,
    unit: string,
    alertStatus: ConsommationAnnualStatus | null,
    barColor: string,
    tokens: TooltipThemeTokens,
    options?: {
      historyHint?: string;
      formatValue?: (value: number) => string;
      /** Autre unité, affichée entre parenthèses. */
      secondary?: string;
    },
  ): string {
    const yearStyle = getChartYearStyle(year);
    const markerUri = svgDataUri(yearStyle.marker(barColor));
    const total = (options?.formatValue ?? ConsommationUtils.formatConsommation)(value);
    const headline = options?.secondary
      ? `${year} : ${total} ${unit} (${options.secondary})`
      : `${year} : ${total} ${unit}`;

    const header = `<div style="display:flex;align-items:center;gap:4px;">
<img src="${markerUri}" width="12" height="12" alt="" />
<span style="font-family:Marianne,sans-serif;font-weight:700;font-size:12px;line-height:1.4;color:${tokens.textContrast};">${headline}</span>
</div>`;

    const isMissingData = alertStatus === CONSOMMATION_ANNUAL_STATUS.MISSING_DATA;
    const badge =
      isMissingData || alertStatus === CONSOMMATION_ANNUAL_STATUS.CONFLICT
        ? {
            background: isMissingData ? tokens.error85 : tokens.warning75,
            iconUri: svgDataUri(
              isMissingData
                ? warningTriangleSvg(tokens.textPrimary)
                : pendingWarningCircleSvg(tokens.textPrimary),
            ),
            label: STATUS_CONFIG[alertStatus].label,
          }
        : null;

    if (!badge) {
      return header;
    }

    const historyHint = options?.historyHint ?? "Voir l'historique des consommations.";
    return `<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">
${header}
<div style="display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:4px 8px;background:${badge.background};border:1px solid rgba(37,37,37,0.1);border-radius:4px;">
<img src="${badge.iconUri}" width="16" height="16" alt="" />
<span style="font-family:Marianne,sans-serif;font-weight:500;font-size:12px;line-height:1.4;color:${tokens.textPrimary};">${badge.label}</span>
</div>
<span style="font-family:Marianne,sans-serif;font-weight:400;font-size:12px;line-height:1.4;color:${tokens.textContrast};">${historyHint}</span>
</div>`;
  }

  private static cssToken(token: string): string {
    return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
  }
}
