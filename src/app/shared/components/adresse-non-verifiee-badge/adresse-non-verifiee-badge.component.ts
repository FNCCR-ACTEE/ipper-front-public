import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { AdresseSource } from '@domains/adresses/adresses.models';

type AdresseNonVerifieeSource = Exclude<AdresseSource, 'ban'>;

interface AdresseNonVerifieeBadge {
  label: string;
  icon: 'edit' | 'upload';
  tooltip: string;
}

@Component({
  selector: 'ipper-adresse-non-verifiee-badge',
  imports: [BadgeComponent, IconComponent, TooltipDirective],
  templateUrl: './adresse-non-verifiee-badge.component.html',
  styleUrl: './adresse-non-verifiee-badge.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdresseNonVerifieeBadgeComponent {
  source = input.required<AdresseNonVerifieeSource>();

  protected readonly TOOLTIP_TITLE = 'Adresse non vérifiée';
  private readonly _badges: Record<AdresseNonVerifieeSource, AdresseNonVerifieeBadge> = {
    manuelle: {
      label: 'Saisie manuelle',
      icon: 'edit',
      tooltip:
        "Cette adresse n'est pas reconnue par la Base Adresse Nationale. La normaliser la rendra compatible avec les futurs échanges de données.",
    },
    import: {
      label: 'Import non reconnu',
      icon: 'upload',
      tooltip:
        "Importée depuis votre fichier, cette adresse n'est pas reconnue par la Base Adresse Nationale. La normaliser la rendra compatible avec de futurs échanges de données.",
    },
  };
  protected readonly badge = computed(() => this._badges[this.source()]);
}
