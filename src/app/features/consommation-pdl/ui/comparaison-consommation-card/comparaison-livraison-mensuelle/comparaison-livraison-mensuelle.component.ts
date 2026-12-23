import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { GroupedBarChartComponent } from '@shared/components/grouped-bar-chart/grouped-bar-chart.component';
import { ComparaisonYearLegendComponent } from '../comparaison-year-legend/comparaison-year-legend.component';

@Component({
  selector: 'ipper-comparaison-livraison-mensuelle',
  imports: [GroupedBarChartComponent, ComparaisonYearLegendComponent, IconComponent],
  templateUrl: './comparaison-livraison-mensuelle.component.html',
  styleUrl: './comparaison-livraison-mensuelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparaisonLivraisonMensuelleComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected readonly unitPdl = this._facade.unitPdl;
  protected readonly yAxisLabel = this._facade.comparaisonMensuelleYAxisLabel;
  protected readonly categories = this._facade.comparaisonMensuelleCategories;
  protected readonly chartSeries = this._facade.comparaisonMensuelleGroupedBarSeries;
  protected readonly hasVisibleYears = this._facade.hasVisibleComparaisonYears;
  protected readonly formatTooltip = this._facade.formatComparaisonMensuelleTooltip;
}
