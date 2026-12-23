import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import type { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

export type SiteEmptyStateKind = 'pdl' | 'water';

const EMPTY_STATE_CONTENT: Record<
  SiteEmptyStateKind,
  {
    title: string;
    description: string;
    illustration: string;
    action?: { label: string; icon: IconName };
  }
> = {
  pdl: {
    title: 'Vous n’avez pas de point de livraison rattaché à ce site',
    description:
      'Rattachez un PDL existant ou créez-en un nouveau pour suivre les consommations de ce site.',
    illustration: 'images/empty-state/site-no-pdl.svg',
    // TODO IS-2027: add the "Rattacher un point de livraison" action
  },
  water: {
    title: 'Vous n’avez pas de compteur d’eau rattaché à ce site',
    description:
      'Ajoutez un compteur d’eau pour suivre la consommation d’eau annuelle de ce site en m³.',
    illustration: 'images/empty-state/site-no-water-meter.svg',
    action: { label: 'Ajouter un compteur d’eau', icon: 'add' },
  },
};

@Component({
  selector: 'ipper-site-empty-state',
  imports: [NgOptimizedImage, ButtonDirective, IconComponent, TooltipDirective],
  templateUrl: './site-empty-state.component.html',
  styleUrl: './site-empty-state.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteEmptyStateComponent {
  readonly kind = input.required<SiteEmptyStateKind>();
  readonly canAct = input(true);
  readonly action = output<void>();

  protected readonly NO_PERMISSION_MESSAGE = NO_PERMISSION_MESSAGE;
  protected readonly content = computed(() => EMPTY_STATE_CONTENT[this.kind()]);
}
