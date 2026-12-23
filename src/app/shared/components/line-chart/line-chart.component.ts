import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { toLineChartSeriesData } from './line-chart.utils';

export interface LineChartSeries {
  id: string;
  name: string;
  /** Token CSS sans `--` (ex: `other-coral`). */
  colorToken: string;
  values: (number | null)[];
  /** URI SVG optionnelle pour le symbole de la série. */
  symbolUri?: string;
}

export type LineChartTooltipFormatter = (params: unknown) => string;

function cssToken(token: string): string {
  return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
}

/** `var(--stroke-strongest, #626F84)` — valeur Figma (#626F84) ; le token DS résout en noir. */
const AXIS_POINTER_COLOR = '#626F84';

@Component({
  selector: 'ipper-line-chart',
  imports: [NgxEchartsDirective],
  templateUrl: './line-chart.component.html',
  styleUrl: './line-chart.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideEchartsCore({ echarts })],
})
export class LineChartComponent {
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
  public readonly series = input.required<LineChartSeries[]>();
  public readonly yAxisLabel = input<string>('');
  public readonly seriesUnit = input<string>('');
  /** Formateur HTML optionnel pour le tooltip multi-séries. */
  public readonly tooltipFormatter = input<LineChartTooltipFormatter>();

  protected readonly chartOptions = computed<EChartsOption>(() => {
    const categories = this.categories();
    const chartSeries = this.series();
    const tooltipFormatter = this.tooltipFormatter();

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'line',
          z: 1,
          lineStyle: {
            color: AXIS_POINTER_COLOR,
            width: 1,
            type: 'solid',
          },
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
        boundaryGap: false,
        axisLine: { show: false },
        axisTick: { show: false },
        axisPointer: {
          type: 'line',
          z: 1,
          lineStyle: {
            color: AXIS_POINTER_COLOR,
            width: 1,
            type: 'solid',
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
          color: this._colorTextTertiary,
          ...this._fontMarianneMedium,
          formatter: (value: number) => value.toLocaleString('fr-FR'),
        },
      },
      series: chartSeries.map((entry) => {
        const color = cssToken(entry.colorToken);
        const markerUri = entry.symbolUri;

        return {
          type: 'line' as const,
          id: entry.id,
          name: entry.name,
          data: toLineChartSeriesData(entry.values),
          connectNulls: false,
          showSymbol: true,
          showAllSymbol: true,
          symbol: markerUri ? (`image://${markerUri}` as const) : 'circle',
          symbolSize: 10,
          lineStyle: { color, width: 2 },
          itemStyle: { color },
          emphasis: {
            focus: 'series' as const,
            symbolSize: 10,
          },
        };
      }),
    };
  });
}
