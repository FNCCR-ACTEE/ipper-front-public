import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import {
  chartBadgeDataUri,
  emptyLivraisonIconPaths,
  pendingWarningCircleIconPaths,
  warningTriangleIconPaths,
} from '@features/consommation-pdl/model/chart-year.styles';

export interface ComboChartData {
  category: string;
  barSerie: number | null;
  lineSerie: number;
  /** Token CSS sans `--` (ex: `other-sky-blue`). Surcharge `barColor` pour cette barre. */
  barItemColor?: string;
}

export type ComboChartTooltipFormatter = (params: unknown) => string;

function cssToken(token: string): string {
  return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
}

@Component({
  selector: 'ipper-combo-chart',
  imports: [NgxEchartsDirective],
  templateUrl: './combo-chart.component.html',
  styleUrl: './combo-chart.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideEchartsCore({ echarts })],
})
export class ComboChartComponent {
  private _colorTooltipBackground = window
    .getComputedStyle(document.body)
    .getPropertyValue('--surface-background-full');
  private _colorTextSecondary = window
    .getComputedStyle(document.body)
    .getPropertyValue('--text-secondary');
  private _colorTextLink = window
    .getComputedStyle(document.body)
    .getPropertyValue('--text-link');
  private _colorWarning40 = window
    .getComputedStyle(document.body)
    .getPropertyValue('--warning-40');
  private _fontMarianneMedium = { fontWeight: 500, fontFamily: 'Marianne', fontSize: 12 };
  private _fontMarianneBold = { fontWeight: 700, fontFamily: 'Marianne', fontSize: 12 };
  public readonly data = input.required<ComboChartData[]>();
  public readonly barYAxisLabel = input<string>('');
  public readonly lineYAxisLabel = input<string>('');
  public readonly lineSeriesUnit = input<string>('');
  public readonly barSeriesUnit = input<string>('');
  public readonly barColor = input<string>('other-yellow');
  public readonly barCategoryGap = input<number>(46);
  /** Formateur HTML optionnel ; à défaut, tooltip `${valeur} ${barSeriesUnit}`. */
  public readonly tooltipFormatter = input<ComboChartTooltipFormatter>();
  /** Catégories pour lesquelles afficher l’icône d’alerte à droite du label d’abscisse. */
  public readonly categoryAlerts = input<readonly string[]>([]);
  /** Catégories dont au moins un mois est en conflit (badge fond warning). */
  public readonly categoryConflicts = input<readonly string[]>([]);
  /** Catégories sans donnée (badge neutre, glyphe « vide »). */
  public readonly categoryEmpties = input<readonly string[]>([]);

  private readonly serializedBarColor = computed(() => {
    const barColor = this.barColor();
    return window.getComputedStyle(document.body).getPropertyValue(`--${barColor}`);
  });

  protected readonly hasLineSerie = computed(() =>
    this.data().some((d) => d.lineSerie !== 0),
  );

  protected readonly chartOptions = computed<EChartsOption>(() => {
    const chartData = this.data();
    const hasLineSerie = this.hasLineSerie();
    const defaultBarColor = this.serializedBarColor();
    const tooltipFormatter = this.tooltipFormatter();
    const categoryAlerts = new Set(this.categoryAlerts());
    const categoryConflicts = new Set(this.categoryConflicts());
    const categoryEmpties = new Set(this.categoryEmpties());
    const hasCategoryBadges =
      categoryAlerts.size > 0 || categoryConflicts.size > 0 || categoryEmpties.size > 0;
    const iconFill = cssToken('text-primary');
    const warningUri = hasCategoryBadges
      ? chartBadgeDataUri(cssToken('signal-error-85'), warningTriangleIconPaths(iconFill))
      : '';
    const conflictUri = hasCategoryBadges
      ? chartBadgeDataUri(
          cssToken('signal-warning-75'),
          pendingWarningCircleIconPaths(iconFill),
        )
      : '';
    const emptyUri = hasCategoryBadges
      ? chartBadgeDataUri(cssToken('neutral-alpha-10'), emptyLivraisonIconPaths(iconFill))
      : '';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
        backgroundColor: this._colorTooltipBackground,
        borderColor: this._colorTooltipBackground,
        borderRadius: 3,
        padding: [4, 8],
        textStyle: { color: '#fff', ...this._fontMarianneBold },
        formatter:
          tooltipFormatter ??
          ((params: unknown) => {
            const items = params as { seriesIndex: number; value: unknown }[];
            const bar = items.find((p) => p.seriesIndex === 0);
            return bar ? `${bar.value} ${this.barSeriesUnit()}` : '';
          }),
      },
      grid: {
        top: 10,
        bottom: 0,
        left: 8,
        right: 8,
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: chartData.map((d) => d.category),
        axisTick: hasCategoryBadges ? { show: false } : undefined,
        axisLine: hasCategoryBadges ? { show: false } : undefined,
        axisLabel: hasCategoryBadges
          ? {
              interval: 0,
              margin: 12,
              color: this._colorTextSecondary,
              formatter: (value: string) => {
                if (categoryConflicts.has(value)) {
                  return `{spacer|}{year|${value}}{gap|}{conflict|}`;
                }
                if (categoryAlerts.has(value)) {
                  return `{spacer|}{year|${value}}{gap|}{warn|}`;
                }
                if (categoryEmpties.has(value)) {
                  return `{spacer|}{year|${value}}{gap|}{empty|}`;
                }
                return `{year|${value}}`;
              },
              rich: {
                spacer: {
                  width: 24,
                  height: 1,
                },
                year: {
                  color: this._colorTextSecondary,
                  fontFamily: 'Marianne',
                  fontSize: 12,
                  lineHeight: 20,
                  verticalAlign: 'middle',
                },
                gap: {
                  width: 4,
                  height: 1,
                },
                warn: {
                  width: 20,
                  height: 20,
                  verticalAlign: 'middle',
                  backgroundColor: { image: warningUri },
                },
                conflict: {
                  width: 20,
                  height: 20,
                  verticalAlign: 'middle',
                  backgroundColor: { image: conflictUri },
                },
                empty: {
                  width: 20,
                  height: 20,
                  verticalAlign: 'middle',
                  backgroundColor: { image: emptyUri },
                },
              },
            }
          : { color: this._colorTextSecondary, fontFamily: 'Marianne', fontSize: 12 },
      },
      yAxis: [
        {
          type: 'value',
          splitNumber: 3,
          axisLabel: {
            color: this._colorTextSecondary,
            ...this._fontMarianneMedium,
            formatter: (value: number) => value.toLocaleString('fr-FR'),
          },
        },
        ...(hasLineSerie
          ? [
              {
                type: 'value' as const,
                position: 'right' as const,
                alignTicks: true,
                axisLabel: {
                  color: this._colorTextLink,
                  ...this._fontMarianneMedium,
                  formatter: (value: number) => value.toLocaleString('fr-FR'),
                },
              },
            ]
          : []),
      ],
      series: [
        {
          type: 'bar',
          yAxisIndex: 0,
          data: chartData.map((d) => {
            if (!d.barItemColor) {
              return d.barSerie;
            }
            const color = cssToken(d.barItemColor);
            return {
              value: d.barSerie,
              itemStyle: { color },
              emphasis: { itemStyle: { color } },
            };
          }),
          barCategoryGap: this.barCategoryGap(),
          itemStyle: { color: defaultBarColor, borderRadius: 3 },
          emphasis: { itemStyle: { color: this._colorWarning40 } },
        },
        ...(hasLineSerie
          ? [
              {
                type: 'line' as const,
                yAxisIndex: 1,
                data: chartData.map((d) => d.lineSerie),
                symbol: 'circle',
                symbolSize: 6,
                itemStyle: { color: this._colorTextLink },
                lineStyle: { color: this._colorTextLink },
                label: {
                  ...this._fontMarianneBold,
                  show: true,
                  position: 'top' as const,
                  color: this._colorTextLink,
                  borderRadius: 3,
                  padding: [2, 4],
                  backgroundColor: 'rgba(255, 255, 255, .6)',
                  formatter: ({ value }: { value: unknown }) =>
                    `${value} ${this.lineSeriesUnit()}`,
                },
              },
            ]
          : []),
      ],
    };
  });
}
