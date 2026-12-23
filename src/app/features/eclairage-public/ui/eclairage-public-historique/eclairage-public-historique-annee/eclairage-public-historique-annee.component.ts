import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, computed, inject, input } from '@angular/core';
import { EclairagePublicHistoriqueConsommationComponent } from '@features/eclairage-public/ui/eclairage-public-historique/eclairage-public-historique-consommation/eclairage-public-historique-consommation.component';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-eclairage-public-historique-annee',
  imports: [
    IconComponent,
    EclairagePublicHistoriqueConsommationComponent,
    ButtonComponent,
    TooltipDirective,
  ],
  templateUrl: './eclairage-public-historique-annee.component.html',
  styleUrl: './eclairage-public-historique-annee.component.less',
})
export class EclairagePublicHistoriqueAnneeComponent {
  public readonly id = input<string>();
  private readonly _facade = inject(EclairagePublicFacade);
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
