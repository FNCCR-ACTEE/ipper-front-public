import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { CollectivitesDeclareesComponent } from '../collectivites-declarees/collectivites-declarees.component';
import { EncartCollectivitesAdherentesComponent } from '../encart-collectivites-adherentes/encart-collectivites-adherentes.component';

@Component({
  selector: 'ipper-bloc-collectivites-adherentes',
  templateUrl: './bloc-collectivites-adherentes.component.html',
  styleUrl: './bloc-collectivites-adherentes.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonDirective,
    CollectivitesDeclareesComponent,
    DetailsCardComponent,
    EncartCollectivitesAdherentesComponent,
    IconComponent,
  ],
  host: {
    '[hidden]': '!isVisible()',
  },
})
export class BlocCollectivitesAdherentesComponent {
  private readonly _facade = inject(CollectivitesAdherentesFacade);

  protected readonly isDeclared = this._facade.isDeclared;
  protected readonly canEditList = this._facade.canEditList;
  protected readonly collectivitesCount = this._facade.collectivitesCount;
  protected readonly isVisible = computed(
    () => this._facade.isUndeclared() || this.isDeclared(),
  );

  protected contactSupport(): void {
    this._facade.contactSupport();
  }

  protected editList(): void {
    this._facade.openDeclaration();
  }
}
