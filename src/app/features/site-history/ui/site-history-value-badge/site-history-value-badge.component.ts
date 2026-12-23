import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SiteHistoryValueType } from '@domains/sites/site-history.models';

@Component({
  selector: 'ipper-site-history-value-badge',
  imports: [IconComponent],
  templateUrl: './site-history-value-badge.component.html',
  styleUrl: './site-history-value-badge.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHistoryValueBadgeComponent {
  public readonly value = input.required<string>();
  public readonly type = input.required<SiteHistoryValueType>();
}
