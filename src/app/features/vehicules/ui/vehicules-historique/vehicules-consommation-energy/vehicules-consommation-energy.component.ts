import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, computed, inject, input } from '@angular/core';
import { EnergyConsommation } from '@domains/consommation-vehicules/consommation-vehicules.models';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';

@Component({
  selector: 'ipper-vehicules-consommation-energy',
  imports: [IconComponent, TooltipDirective, CheckOverflowDirective],
  templateUrl: './vehicules-consommation-energy.component.html',
  styleUrl: './vehicules-consommation-energy.component.less',
  host: {
    '[style.opacity]': 'hasValue() ? 1 : .7',
  },
})
export class VehiculesConsommationEnergyComponent {
  private readonly _facade = inject(VehiculesFacade);
  public readonly consommationEnergy = input<EnergyConsommation>();
  /** Libellé court (ex. Essence) pour l’accessibilité et les tests E2E. */
  public readonly sectionLabel = input.required<string>();
  protected readonly unit = computed(() => {
    const consommation = this.consommationEnergy();
    return consommation?.unit === 'litre' ? 'L' : 'kWh';
  });
  protected readonly hasValue = computed(() => {
    const consommationEnergy = this.consommationEnergy();
    return this._facade.hasValueForEnergy(consommationEnergy);
  });
}
