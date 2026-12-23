import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { UsageIconPipe, UsagePipe } from '@shared/pipes/usage.pipe';
import { Usage } from '@shared/tools/usages.utils';

// TODO: migrer vers ipper-usage (shared/components/usage, PR #816) une fois mergée
@Component({
  selector: 'ipper-usage-cell',
  imports: [
    CheckOverflowDirective,
    IconComponent,
    TooltipDirective,
    UsageIconPipe,
    UsagePipe,
  ],
  templateUrl: './usage-cell.component.html',
  styleUrl: './usage-cell.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsageCellComponent {
  readonly usage = input<Usage | null>(null);
}
