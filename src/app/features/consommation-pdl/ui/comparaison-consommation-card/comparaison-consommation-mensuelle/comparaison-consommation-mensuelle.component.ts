import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { LineChartComponent } from '@shared/components/line-chart/line-chart.component';
import { ComparaisonYearLegendComponent } from '../comparaison-year-legend/comparaison-year-legend.component';

@Component({
  selector: 'ipper-comparaison-consommation-mensuelle',
  imports: [LineChartComponent, ComparaisonYearLegendComponent],
  templateUrl: './comparaison-consommation-mensuelle.component.html',
  styleUrl: './comparaison-consommation-mensuelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparaisonConsommationMensuelleComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected readonly unitPdl = this._facade.chartSeriesUnit;
  protected readonly yAxisLabel = this._facade.comparaisonMensuelleYAxisLabel;
  protected readonly categories = this._facade.comparaisonMensuelleCategories;
  protected readonly chartSeries = this._facade.comparaisonMensuelleChartSeries;
  protected readonly formatTooltip = this._facade.formatComparaisonMensuelleTooltip;
}
