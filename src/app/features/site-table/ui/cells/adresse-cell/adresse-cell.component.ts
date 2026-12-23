import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';

@Component({
  selector: 'ipper-adresse-cell',
  imports: [CheckOverflowDirective, TooltipDirective],
  templateUrl: './adresse-cell.component.html',
  styleUrl: './adresse-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdresseCellComponent {
  readonly adresse = input<string | null>(null);
  readonly adresseManquante = input(false);
}
