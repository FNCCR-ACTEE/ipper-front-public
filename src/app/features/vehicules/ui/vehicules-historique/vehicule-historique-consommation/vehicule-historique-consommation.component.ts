import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { Component, input } from '@angular/core';
import { ConsommationVehicule } from '@domains/consommation-vehicules/consommation-vehicules.models';
import { VehiculesConsommationEnergyComponent } from '@features/vehicules/ui/vehicules-historique/vehicules-consommation-energy/vehicules-consommation-energy.component';

@Component({
  selector: 'ipper-vehicule-historique-consommation',
  imports: [IconEnergyComponent, VehiculesConsommationEnergyComponent],
  templateUrl: './vehicule-historique-consommation.component.html',
  styleUrl: './vehicule-historique-consommation.component.less',
})
export class VehiculeHistoriqueConsommationComponent {
  public readonly consommation = input<ConsommationVehicule | null>();
}
