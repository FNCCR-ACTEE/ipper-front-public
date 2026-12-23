import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { EnergiePdlCardComponent } from '../energie-pdl-card/energie-pdl-card.component';
import { SiteEmptyStateComponent } from '../site-empty-state/site-empty-state.component';

@Component({
  selector: 'ipper-energie-list-card',
  imports: [
    DetailsCardComponent,
    IconComponent,
    ButtonDirective,
    TooltipDirective,
    EnergiePdlCardComponent,
    SiteEmptyStateComponent,
  ],
  templateUrl: './energie-list-card.component.html',
  styleUrl: './energie-list-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnergieListCardComponent {
  private readonly _facade = inject(IdentiteSiteFacade);

  readonly kind = input<'energy' | 'water'>('energy');

  protected readonly isWater = computed(() => this.kind() === 'water');
  protected readonly titleId = computed(() =>
    this.isWater() ? 'fiche-compteur-eau-site' : 'fiche-energies-site',
  );
  protected readonly pdls = computed(() =>
    this.isWater() ? this._facade.siteWaterMeters() : this._facade.siteEnergyPdls(),
  );
  protected readonly groups = computed(() =>
    this.isWater()
      ? this._facade.waterMeterGroups()
      : this._facade.pdlsGroupedByEnergie(),
  );
  protected readonly isAddShown = computed(
    () => !this.isWater() || this.pdls().length > 0,
  );
  protected readonly canWritePdl = this._facade.canWritePdl;

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }

  protected add(): void {
    if (this.isWater()) {
      this._facade.goToCreateWaterMeter();
      return;
    }
    this._facade.goToCreatePdl();
  }
}
