import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-readonly-cell',
  imports: [TooltipDirective],
  templateUrl: './readonly-cell.component.html',
  styleUrl: './readonly-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadonlyCellComponent {
  readonly tooltip = input.required<string>();
}
