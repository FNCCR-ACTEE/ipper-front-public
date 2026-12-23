import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

export const LOCALISER_TOOLTIP =
  'Parcelles cadastrales manquantes, cliquez ici pour localiser votre site.';

@Component({
  selector: 'ipper-localiser-cell',
  imports: [ButtonDirective, IconComponent, TooltipDirective],
  templateUrl: './localiser-cell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocaliserCellComponent {
  readonly siteNom = input.required<string>();
  readonly localiser = output<void>();

  protected get LOCALISER_TOOLTIP() {
    return LOCALISER_TOOLTIP;
  }
}
