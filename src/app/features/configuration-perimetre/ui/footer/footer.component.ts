import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';

@Component({
  selector: 'ipper-configuration-perimetre-footer',
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonDirective],
})
export class ConfigurationPerimetreFooterComponent {
  private readonly _facade = inject(ConfigurationPerimetreFacade);

  protected readonly hasResultatImport = this._facade.hasResultatImport;
  protected readonly nbRetenues = this._facade.nbRetenues;
  protected readonly isDeclarationPending = this._facade.isDeclarationPending;
  protected readonly canConfirm = this._facade.canConfirm;
  protected readonly collectivitesLabel = computed(() =>
    this.nbRetenues() > 1 ? 'collectivités' : 'collectivité',
  );

  protected cancel(): void {
    if (this.hasResultatImport()) {
      this._facade.abandonResultatImport();
    } else {
      this._facade.exit();
    }
  }

  protected declarerPerimetre(): void {
    this._facade.openDeclarationPerimetreModal();
  }
}
