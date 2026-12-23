import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SiteHistoryActivity } from '@domains/sites/site-history.models';
import {
  getSiteHistoryActorLabel,
  getSiteHistoryDisplayEntityName,
  isSiteHistoryCreation,
  isSiteHistoryImport,
} from '@domains/sites/site-history.utils';
import { SiteHistoryFacade } from '@features/site-history/site-history.facade';
import { SiteHistoryValueBadgeComponent } from '../site-history-value-badge/site-history-value-badge.component';

@Component({
  selector: 'ipper-site-history-row',
  imports: [DatePipe, IconComponent, SiteHistoryValueBadgeComponent],
  templateUrl: './site-history-row.component.html',
  styleUrl: './site-history-row.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHistoryRowComponent {
  public readonly activity = input.required<SiteHistoryActivity>();

  private readonly _facade = inject(SiteHistoryFacade);

  protected readonly actorLabel = computed(() =>
    getSiteHistoryActorLabel(this.activity()),
  );
  protected readonly entityName = computed(() =>
    getSiteHistoryDisplayEntityName(this.activity(), this._facade.selectedSite()?.nom),
  );
  protected readonly fieldChanges = computed(() =>
    this._facade.getHistoryFieldChanges(this.activity()),
  );
  protected readonly isImport = computed(() => isSiteHistoryImport(this.activity()));
  protected readonly isCreation = computed(() => isSiteHistoryCreation(this.activity()));
  protected readonly showEntityName = computed(() => !!this.entityName());
}
