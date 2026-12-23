/**
 * Composant liste des activités d'audit
 */

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { AuditsFacade } from '@features/admin-audits/audits.facade';
import { ActivityCardComponent } from '../activity-card/activity-card.component';

@Component({
  selector: 'ipper-activities-list',
  imports: [ActivityCardComponent, ButtonComponent, IconComponent, SpinnerComponent],
  templateUrl: './activities-list.component.html',
  styleUrl: './activities-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivitiesListComponent {
  protected readonly facade = inject(AuditsFacade);
}
