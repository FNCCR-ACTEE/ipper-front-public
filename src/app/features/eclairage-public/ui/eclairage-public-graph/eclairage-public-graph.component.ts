import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { ComboChartComponent } from '@shared/components/combo-chart/combo-chart.component';

@Component({
  selector: 'ipper-eclairage-public-graph',
  imports: [IconComponent, ComboChartComponent],
  templateUrl: './eclairage-public-graph.component.html',
  styleUrl: './eclairage-public-graph.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    'aria-label': 'Consommation (en kWh) et nombre de points lumineux depuis 2021',
  },
})
export class EclairagePublicGraphComponent {
  private readonly _facade = inject(EclairagePublicFacade);
  protected readonly consumptionSeries = this._facade.consumptionSeries;
  protected readonly chartBarColor = this._facade.chartBarColor;
  protected readonly hasData = this._facade.hasData;
}
