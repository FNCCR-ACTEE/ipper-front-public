import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

export interface GroupedBarChartSeries {
  id: string;
  name: string;
  /** Token CSS sans `--` (ex: `other-coral`). */
  colorToken: string;
  values: (number | null)[];
}

export type GroupedBarChartTooltipFormatter = (params: unknown) => string;

function cssToken(token: string): string {
  return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
}

@Component({
  selector: 'ipper-grouped-bar-chart',
  imports: [NgxEchartsDirective],
  templateUrl: './grouped-bar-chart.component.html',
  styleUrl: './grouped-bar-chart.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideEchartsCore({ echarts })],
})
export class GroupedBarChartComponent {
  private readonly _colorTooltipBackground = window
    .getComputedStyle(document.body)
    .getPropertyValue('--surface-background-full');
  private readonly _colorTextSecondary = window
    .getComputedStyle(document.body)
    .getPropertyValue('--text-secondary');
  private readonly _colorTextTertiary = window
    .getComputedStyle(document.body)
    .getPropertyValue('--text-tertiary');
  private readonly _fontMarianneMedium = {
    fontWeight: 500,
    fontFamily: 'Marianne',
    fontSize: 12,
  };
  private readonly _fontMarianneBold = {
    fontWeight: 700,
    fontFamily: 'Marianne',
    fontSize: 12,
  };

  public readonly categories = input.required<readonly string[]>();
  public readonly series = input.required<GroupedBarChartSeries[]>();
  public readonly yAxisLabel = input<string>('');
  public readonly seriesUnit = input<string>('');
  /** Formateur HTML optionnel pour le tooltip multi-séries. */
  public readonly tooltipFormatter = input<GroupedBarChartTooltipFormatter>();
  /**
   * Largeur max d’une barre en px (maquette : 22px). Sans ça, une seule année
   * étire la barre sur tout le mois ; avec une valeur trop fixe, le groupe
   * déborde sur les mois voisins.
   */
  public readonly barMaxWidth = input<number>(22);
  /**
   * Écart entre les mois. Doit rester une chaîne pourcentage (`'20%'`), pas un
   * nombre : ECharts interprète `20` comme 20 px.
   */
  public readonly barCategoryGap = input<string>('20%');
  /**
   * Écart entre barres d’un même mois. Doit rester une chaîne pourcentage
   * (`'9%'` ≈ 2px) : un nombre `9` est lu comme 900 % et décale les séries.
   */
  public readonly barGap = input<string>('9%');

  protected readonly chartOptions = computed<EChartsOption>(() => {
    const categories = this.categories();
    const chartSeries = this.series();
    const tooltipFormatter = this.tooltipFormatter();
    const emptyFill = cssToken('surface-background-empty') || '#fff';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
        backgroundColor: this._colorTooltipBackground,
        borderColor: this._colorTooltipBackground,
        borderRadius: 3,
        padding: [8, 8],
        textStyle: { color: '#fff', ...this._fontMarianneBold },
        formatter:
          tooltipFormatter ??
          ((params: unknown) => {
            const items = params as { seriesName?: string; value?: unknown }[];
            return items
              .filter((item) => item.value !== null && item.value !== undefined)
              .map((item) => `${item.seriesName} : ${item.value} ${this.seriesUnit()}`)
              .join('<br/>');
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
        data: [...categories],
        boundaryGap: true,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: {
          show: true,
          lineStyle: {
            color: cssToken('stroke-standard'),
          },
        },
        axisLabel: {
          color: this._colorTextTertiary,
          ...this._fontMarianneMedium,
          interval: 0,
        },
      },
      yAxis: {
        type: 'value',
        splitNumber: 8,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: {
          lineStyle: {
            color: cssToken('stroke-standard'),
            type: 'dashed',
          },
        },
        axisLabel: {
          color: this._colorTextSecondary,
          ...this._fontMarianneMedium,
          formatter: (value: number) => value.toLocaleString('fr-FR'),
        },
      },
      series: chartSeries.map((entry) => {
        const color = cssToken(entry.colorToken);

        return {
          type: 'bar' as const,
          id: entry.id,
          name: entry.name,
          data: entry.values,
          barMaxWidth: this.barMaxWidth(),
          barGap: this.barGap(),
          barCategoryGap: this.barCategoryGap(),
          itemStyle: {
            color,
            borderColor: emptyFill,
            borderWidth: 1,
            borderRadius: 4,
          },
          emphasis: {
            itemStyle: { color },
          },
        };
      }),
    };
  });
}
