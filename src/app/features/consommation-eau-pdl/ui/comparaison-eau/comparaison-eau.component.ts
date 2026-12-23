import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ComboChartComponent } from '@shared/components/combo-chart/combo-chart.component';
import { ConsommationEauPdlFacade } from '../../consommation-eau-pdl.facade';

@Component({
  selector: 'ipper-comparaison-eau',
  imports: [ComboChartComponent],
  templateUrl: './comparaison-eau.component.html',
  styleUrl: './comparaison-eau.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparaisonEauComponent {
  private readonly _facade = inject(ConsommationEauPdlFacade);

  protected readonly title = this._facade.chartTitle;
  protected readonly unit = this._facade.unit;
  protected readonly yAxisLabel = this._facade.chartYAxisLabel;
  protected readonly chartData = this._facade.chartData;
  protected readonly emptyYears = this._facade.chartEmptyYears;
  protected readonly formatTooltip = this._facade.formatChartTooltip;
}
