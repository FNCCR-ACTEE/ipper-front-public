import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { ScenarioCollectivitesAdherentes } from '../../collectivites-adherentes.scenario';
import {
  collectivitesCountLabel,
  managedListLabel,
  MISSING_COLLECTIVITE_LABEL,
} from '../../collectivites-adherentes.texts';

@Component({
  selector: 'ipper-barre-collectivites-adherentes',
  templateUrl: './barre-collectivites-adherentes.component.html',
  styleUrl: './barre-collectivites-adherentes.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonDirective, IconComponent],
  host: {
    '[hidden]': '!isVisible()',
  },
})
export class BarreCollectivitesAdherentesComponent {
  private readonly _facade = inject(CollectivitesAdherentesFacade);

  readonly declarationOpened = output<void>();

  protected readonly isAdmin = computed(
    () => this._facade.scenario() === ScenarioCollectivitesAdherentes.DECLARED_ADMIN,
  );
  protected readonly isVisible = computed(() => {
    const scenario = this._facade.scenario();
    return (
      scenario === ScenarioCollectivitesAdherentes.DECLARED_ADMIN ||
      scenario === ScenarioCollectivitesAdherentes.DECLARED_USER
    );
  });
  protected readonly countLabel = computed(() =>
    collectivitesCountLabel(this._facade.collectivitesCount()),
  );
  protected readonly hintLabel = computed(() =>
    this.isAdmin()
      ? MISSING_COLLECTIVITE_LABEL
      : managedListLabel(this._facade.adminCount()),
  );

  constructor() {
    this._facade.refresh();
  }

  protected editList(): void {
    this._facade.openDeclaration();
    this.declarationOpened.emit();
  }
}
