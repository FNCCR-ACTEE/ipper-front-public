/**
 * Composant liste des logs HTTP
 */

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { AuditsFacade } from '@features/admin-audits/audits.facade';
import { HttpLogCardComponent } from '../http-logs-card/http-log-card.component';

@Component({
  selector: 'ipper-http-logs-list',
  imports: [HttpLogCardComponent, ButtonComponent, IconComponent, SpinnerComponent],
  templateUrl: './http-logs-list.component.html',
  styleUrl: './http-logs-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HttpLogsListComponent {
  protected readonly facade = inject(AuditsFacade);
}
