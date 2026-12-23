import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { EmptyContainerIconComponent } from '@shared/components/empty-container-icon/empty-container-icon.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

@Component({
  selector: 'ipper-consommation-pdl-empty-state',
  imports: [
    ButtonDirective,
    EmptyContainerIconComponent,
    IconComponent,
    TooltipDirective,
  ],
  templateUrl: './consommation-pdl-empty-state.component.html',
  styleUrl: './consommation-pdl-empty-state.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationPdlEmptyStateComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  protected readonly NO_PERMISSION_MESSAGE = NO_PERMISSION_MESSAGE;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly isLivraison = this._facade.isLivraison;

  protected readonly description = computed(() =>
    this.isLivraison()
      ? "Il n'y a pas encore de données de livraison."
      : "Il n'y a pas encore de données de consommation.",
  );

  protected readonly addButtonLabel = computed(() =>
    this.isLivraison() ? 'Ajouter une livraison' : 'Ajouter une consommation',
  );

  protected addEntry(): void {
    if (this.isLivraison()) {
      this._facade.addLivraison();
      return;
    }
    this._facade.addConsommation();
  }
}
