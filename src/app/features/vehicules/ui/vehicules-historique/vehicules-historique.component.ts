import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { VehiculesHistoriqueAnneeComponent } from '@features/vehicules/ui/vehicules-historique/vehicules-historique-annee/vehicules-historique-annee.component';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';

@Component({
  selector: 'ipper-vehicules-historique',
  imports: [IconComponent, VehiculesHistoriqueAnneeComponent],
  templateUrl: './vehicules-historique.component.html',
  styleUrl: './vehicules-historique.component.less',
})
export class VehiculesHistoriqueComponent {
  private _facade = inject(VehiculesFacade);
  protected readonly consommationsPerYearList = this._facade.consommationsPerYearList;
  protected readonly hasNoConsommations = this._facade.hasNoConsommations;
}
