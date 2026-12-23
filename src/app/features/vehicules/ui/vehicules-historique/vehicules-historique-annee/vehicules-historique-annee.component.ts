import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, computed, inject, input } from '@angular/core';
import { VehiculeHistoriqueConsommationComponent } from '@features/vehicules/ui/vehicules-historique/vehicule-historique-consommation/vehicule-historique-consommation.component';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-vehicules-historique-annee',
  imports: [
    IconComponent,
    VehiculeHistoriqueConsommationComponent,
    ButtonComponent,
    TooltipDirective,
  ],
  templateUrl: './vehicules-historique-annee.component.html',
  styleUrl: './vehicules-historique-annee.component.less',
})
export class VehiculesHistoriqueAnneeComponent {
  public readonly id = input<string>();
  private readonly _facade = inject(VehiculesFacade);
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly canWrite = this._facade.canWrite;
  protected readonly consommation = computed(() => {
    const consommationsMap = this._facade.consommationsPerYearMap();
    const id = this.id();
    if (id) {
      return consommationsMap[id];
    }
    return null;
  });

  public openEditConsoModal(consoId: string | undefined): void {
    if (consoId !== undefined) {
      this._facade.openEditConsommation(consoId);
    }
  }
}
