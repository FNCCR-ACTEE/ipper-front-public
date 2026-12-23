import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VEHICULE_ENERGY } from '@domains/consommation-vehicules/consommation-vehicules.models';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';
import { ChartFilterRadioComponent } from '@shared/components/chart-filter-radio/chart-filter-radio.component';
import { TabSwitchComponent } from '@shared/components/tab-switch/tab-switch.component';

@Component({
  selector: 'ipper-vehicules-graph-interactions',
  imports: [TabSwitchComponent, ChartFilterRadioComponent],
  templateUrl: './vehicules-graph-interactions.component.html',
  styleUrl: './vehicules-graph-interactions.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehiculesGraphInteractionsComponent {
  private readonly _facade = inject(VehiculesFacade);
  protected readonly selectedEnergy = this._facade.selectedEnergy;
  protected readonly energySelection = VEHICULE_ENERGY;
  protected readonly actions = [
    {
      action: () => this._facade.selectEnergy(this.energySelection.ALL),
      label: 'Thermique',
    },
    {
      action: () => this._facade.selectEnergy(this.energySelection.ELECTRIQUE),
      label: 'Électrique',
    },
  ];

  public selectEnergy(energy: VEHICULE_ENERGY): void {
    this._facade.selectEnergy(energy);
  }
}
