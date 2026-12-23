import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { BatimentHpeIconComponent } from '@shared/components/batiment-hpe-icon/batiment-hpe-icon.component';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { CapitalizePipe } from '@shared/pipes/capitalize.pipe';

@Component({
  selector: 'ipper-hpe-cell',
  imports: [
    BatimentHpeIconComponent,
    CapitalizePipe,
    CheckOverflowDirective,
    TooltipDirective,
  ],
  templateUrl: './hpe-cell.component.html',
  styleUrl: './hpe-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HpeCellComponent {
  readonly niveau = input.required<NiveauHpe>();
  readonly tooltipText = input('');
  readonly tooltipTitle = input('');
}
