import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UsageColorPipe, UsageIconPipe, UsagePipe } from '@shared/pipes/usage.pipe';
import { Usage } from '@shared/tools/usages.utils';

@Component({
  selector: 'ipper-usage',
  imports: [BadgeComponent, IconComponent, UsagePipe, UsageColorPipe, UsageIconPipe],
  template: `
    <actee-badge [color]="usage() | usageColor">
      <actee-icon aria-hidden="true" [name]="usage() | usageIcon" />
      <span>{{ usage() | usage }}</span>
    </actee-badge>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsageComponent {
  usage = input.required<Usage | null, Usage | '' | null>({
    transform: (usage) => usage || null,
  });
}
