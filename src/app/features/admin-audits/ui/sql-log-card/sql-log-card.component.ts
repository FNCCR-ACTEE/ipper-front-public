/**
 * Composant carte de log SQL avec bordure colorée selon le type d'opération
 */

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { formatDistanceToNow, isValid } from 'date-fns';
import { fr } from 'date-fns/locale';
import { SQL_OPERATION_CONFIGS, SqlLog } from '@domains/admin/sql-logs/sql-logs.models';

@Component({
  selector: 'ipper-sql-log-card',
  imports: [BadgeComponent, JsonPipe],
  templateUrl: './sql-log-card.component.html',
  styleUrl: './sql-log-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SqlLogCardComponent {
  readonly log = input.required<SqlLog>();

  readonly operationConfig = computed(
    () => SQL_OPERATION_CONFIGS[this.log().operation] ?? SQL_OPERATION_CONFIGS.OTHER,
  );
  readonly borderColor = computed(() => this.operationConfig().borderColor);

  readonly isSlow = computed(() => this.log().durationMs > 1000);

  readonly timeAgo = computed(() => {
    const date = new Date(this.log().createdAt);
    return isValid(date)
      ? formatDistanceToNow(date, { addSuffix: true, locale: fr })
      : '';
  });
}
