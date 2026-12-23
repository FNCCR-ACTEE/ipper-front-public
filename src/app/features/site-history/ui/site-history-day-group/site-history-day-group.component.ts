import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SiteHistoryDayGroup } from '@domains/sites/site-history.models';
import { SiteHistoryFacade } from '@features/site-history/site-history.facade';
import { SiteHistoryRowComponent } from '../site-history-row/site-history-row.component';

@Component({
  selector: 'ipper-site-history-day-group',
  imports: [DatePipe, IconComponent, SiteHistoryRowComponent],
  templateUrl: './site-history-day-group.component.html',
  styleUrl: './site-history-day-group.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHistoryDayGroupComponent {
  public readonly dayGroup = input.required<SiteHistoryDayGroup>();

  private readonly _facade = inject(SiteHistoryFacade);

  protected isExpanded(dateKey: string): boolean {
    return this._facade.isDateExpanded(dateKey);
  }

  protected toggleDateGroup(dateKey: string): void {
    this._facade.toggleDateGroup(dateKey);
  }
}
