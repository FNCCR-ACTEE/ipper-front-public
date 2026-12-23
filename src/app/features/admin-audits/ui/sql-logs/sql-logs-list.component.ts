/**
 * Composant liste des logs SQL
 */

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { AuditsFacade } from '@features/admin-audits/audits.facade';
import { SqlLogCardComponent } from '../sql-log-card/sql-log-card.component';

@Component({
  selector: 'ipper-sql-logs-list',
  imports: [SqlLogCardComponent, ButtonComponent, IconComponent, SpinnerComponent],
  templateUrl: './sql-logs-list.component.html',
  styleUrl: './sql-logs-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SqlLogsListComponent {
  protected readonly facade = inject(AuditsFacade);
}
