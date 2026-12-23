import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { SiteHistoryFacade } from '@features/site-history/site-history.facade';
import { SiteHistoryDayGroupComponent } from './site-history-day-group/site-history-day-group.component';

@Component({
  selector: 'ipper-site-history',
  imports: [SiteHistoryDayGroupComponent, SpinnerComponent, IconComponent],
  templateUrl: './site-history.component.html',
  styleUrl: './site-history.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHistoryComponent {
  private readonly _facade = inject(SiteHistoryFacade);

  protected readonly groupedActivities = this._facade.groupedActivities;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly hasActivities = this._facade.hasActivities;
}
