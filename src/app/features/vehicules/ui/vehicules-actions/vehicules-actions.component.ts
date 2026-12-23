import { Component, inject } from '@angular/core';
import { VehiculesAddConsommationComponent } from '@features/vehicules/ui/vehicules-actions/vehicules-add-consommation/vehicules-add-consommation.component';
import { VehiculesAllFilledComponent } from '@features/vehicules/ui/vehicules-actions/vehicules-all-filled/vehicules-all-filled.component';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';

@Component({
  selector: 'ipper-vehicules-actions',
  imports: [VehiculesAddConsommationComponent, VehiculesAllFilledComponent],
  templateUrl: './vehicules-actions.component.html',
  styleUrl: './vehicules-actions.component.less',
})
export class VehiculesActionsComponent {
  private readonly _facade = inject(VehiculesFacade);
  protected readonly isAllDataFilled = this._facade.isAllDataFilled;
}
