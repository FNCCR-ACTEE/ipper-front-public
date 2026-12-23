/**
 * Composant carte de log HTTP avec bordure colorée selon le code de statut
 */

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { formatDistanceToNow, isValid } from 'date-fns';
import { fr } from 'date-fns/locale';
import { getHttpStatusConfig, HttpLog } from '@domains/admin/http-logs/http-logs.models';

@Component({
  selector: 'ipper-http-log-card',
  imports: [BadgeComponent, JsonPipe],
  templateUrl: './http-log-card.component.html',
  styleUrl: './http-log-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HttpLogCardComponent {
  readonly log = input.required<HttpLog>();

  readonly statusConfig = computed(() => getHttpStatusConfig(this.log().statusCode));
  readonly borderColor = computed(() => this.statusConfig().borderColor);

  readonly methodBadgeColor = computed(() => {
    const method = this.log().method;
    if (method === 'GET') return 'info';
    if (method === 'POST') return 'success';
    if (method === 'PUT' || method === 'PATCH') return 'warning';
    if (method === 'DELETE') return 'error';
    return 'info';
  });

  readonly isSlow = computed(() => this.log().durationMs > 1000);

  readonly timeAgo = computed(() => {
    const date = new Date(this.log().createdAt);
    return isValid(date)
      ? formatDistanceToNow(date, { addSuffix: true, locale: fr })
      : '';
  });
}
