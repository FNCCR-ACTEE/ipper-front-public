import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { ComboChartComponent } from '@shared/components/combo-chart/combo-chart.component';

@Component({
  selector: 'ipper-comparaison-consommation-annuelle',
  imports: [ComboChartComponent],
  templateUrl: './comparaison-consommation-annuelle.component.html',
  styleUrl: './comparaison-consommation-annuelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparaisonConsommationAnnuelleComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected readonly unitPdl = this._facade.chartSeriesUnit;
  protected readonly yAxisLabel = this._facade.comparaisonYAxisLabel;
  protected readonly chartData = this._facade.annualChartData;
  protected readonly categoryAlerts = this._facade.annualChartCategoryAlerts;
  protected readonly categoryConflicts = this._facade.annualChartCategoryConflicts;
  protected readonly categoryEmpties = this._facade.annualChartCategoryEmpties;
  protected readonly formatTooltip = this._facade.formatAnnualChartTooltip;
}
