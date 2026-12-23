/**
 * Composant carte d'activité avec bordure colorée selon le type d'action
 */

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import {
  AuditActivity,
  getActivityEntityTypeLabel,
  resolveActivityActionConfig,
} from '@domains/admin/activities/activities.models';
import {
  getSiteHistoryActorLabel,
  getSiteHistoryDisplayEntityName,
  getSiteHistoryFieldChanges,
} from '@domains/sites/site-history.utils';
import { SiteHistoryValueBadgeComponent } from '@features/site-history/ui/site-history-value-badge/site-history-value-badge.component';
import { formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale/fr';

@Component({
  selector: 'ipper-activity-card',
  imports: [BadgeComponent, SiteHistoryValueBadgeComponent],
  templateUrl: './activity-card.component.html',
  styleUrl: './activity-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityCardComponent {
  readonly activity = input.required<AuditActivity>();

  readonly actionConfig = computed(() => resolveActivityActionConfig(this.activity()));
  readonly borderColor = computed(() => this.actionConfig().borderColor);
  readonly badgeColor = computed(() => this.actionConfig().badgeColor);
  readonly actionLabel = computed(() => this.actionConfig().label);
  readonly entityTypeLabel = computed(() =>
    getActivityEntityTypeLabel(this.activity().entityType),
  );

  readonly actorLabel = computed(() => getSiteHistoryActorLabel(this.activity()));
  readonly entityName = computed(() =>
    getSiteHistoryDisplayEntityName(
      this.activity(),
      this.activity().entityName ?? this.activity().parentEntityName,
    ),
  );
  readonly fieldChanges = computed(() => getSiteHistoryFieldChanges(this.activity()));

  readonly timeAgo = computed(() => {
    const createdAt = this.activity().createdAt;

    if (!createdAt) {
      return '—';
    }

    const date = parseISO(createdAt);

    if (!isValid(date)) {
      return '—';
    }

    return formatDistanceToNow(date, { addSuffix: true, locale: fr });
  });
}
