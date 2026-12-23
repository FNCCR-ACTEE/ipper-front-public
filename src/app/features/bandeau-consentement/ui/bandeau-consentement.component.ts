import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { BANDEAU_CONSENTEMENT_VARIANTE } from '@domains/consentements/consentements.models';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { IconName } from '@shared/components/icons/icon/icon-names';
import { BandeauConsentementFacade } from '../bandeau-consentement.facade';

const BADGES: { icon: IconName; label: string }[] = [
  { icon: 'history', label: '36 mois d’historique' },
  { icon: 'refresh', label: 'Mise à jour mensuelle' },
  { icon: 'chart', label: 'Graphiques complets' },
];

@Component({
  selector: 'ipper-bandeau-consentement',
  templateUrl: './bandeau-consentement.component.html',
  styleUrl: './bandeau-consentement.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonDirective, BadgeComponent, IconComponent],
  host: {
    '[hidden]': '!visible()',
  },
})
export class BandeauConsentementComponent {
  private readonly _facade = inject(BandeauConsentementFacade);

  readonly dismissible = input(false);
  readonly pdlId = input<string | null>(null);

  protected readonly badges = BADGES;
  protected readonly variante = this._facade.variante;
  protected readonly relancerHref = this._facade.relancerHref;
  protected readonly supportHref = this._facade.supportHref;

  protected readonly visible = computed(() => {
    if (this._facade.isLoading() || this._facade.variante() === null) {
      return false;
    }
    if (!this.dismissible()) {
      return true;
    }
    return !this._facade.isDismissed(this.pdlId());
  });

  protected readonly hint = computed(() =>
    this._facade.variante() === BANDEAU_CONSENTEMENT_VARIANTE.ADMIN
      ? '2 min · valable pour tous vos PDL'
      : 'Seul un administrateur de la collectivité peut donner l’accord.',
  );

  protected activate(): void {
    this._facade.activate();
  }

  protected proposerAdministrateur(): void {
    this._facade.proposerAdministrateur();
  }

  protected dismiss(): void {
    const pdlId = this.pdlId();
    if (pdlId) {
      this._facade.dismiss(pdlId);
    }
  }
}
