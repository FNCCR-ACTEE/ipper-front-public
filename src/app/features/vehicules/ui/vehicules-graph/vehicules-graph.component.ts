import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { VehiculesGraphInteractionsComponent } from '@features/vehicules/ui/vehicules-graph-interactions/vehicules-graph-interactions.component';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';
import { ComboChartComponent } from '@shared/components/combo-chart/combo-chart.component';

@Component({
  selector: 'ipper-vehicules-graph',
  imports: [IconComponent, ComboChartComponent, VehiculesGraphInteractionsComponent],
  templateUrl: './vehicules-graph.component.html',
  styleUrl: './vehicules-graph.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehiculesGraphComponent {
  private readonly _facade = inject(VehiculesFacade);
  protected readonly selectedEnergy = this._facade.selectedEnergy;
  protected readonly consumptionSeries = this._facade.consumptionSeries;
  protected readonly hasData = this._facade.hasData;
  protected readonly chartBarColor = this._facade.chartBarColor;
  protected readonly title = computed(() => {
    const selectedEnergy = this.selectedEnergy();
    const energyUnit = selectedEnergy !== 'electrique' ? 'L' : 'kWh';
    const energyLabel = selectedEnergy === 'all' ? 'thermiques' : selectedEnergy;
    return `Consommation (en ${energyUnit}) et nombre de véhicules ${energyLabel === 'electrique' ? 'électriques' : energyLabel} depuis 2021`;
  });
}
