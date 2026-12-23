import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, inject } from '@angular/core';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-vehicules-add-consommation',
  imports: [IconComponent, ButtonComponent, TooltipDirective],
  templateUrl: './vehicules-add-consommation.component.html',
  styleUrl: './vehicules-add-consommation.component.less',
})
export class VehiculesAddConsommationComponent {
  private readonly _facade = inject(VehiculesFacade);
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly canWrite = this._facade.canWrite;

  public openAddConsommation(): void {
    this._facade.openAddConsommation();
  }
}
