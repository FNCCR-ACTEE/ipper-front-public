import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { HistoriqueLivraisonAnnuelleComponent } from './historique-livraison-annuelle/historique-livraison-annuelle.component';

@Component({
  selector: 'ipper-historique-livraison',
  imports: [
    IconComponent,
    TooltipDirective,
    HistoriqueLivraisonAnnuelleComponent,
    ButtonDirective,
  ],
  templateUrl: './historique-livraison.component.html',
  styleUrl: './historique-livraison.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoriqueLivraisonComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }

  protected readonly canWrite = this._facade.canWrite;
  protected readonly cardTitle = this._facade.cardTitle;

  protected addLivraison(): void {
    this._facade.addLivraison();
  }
}
