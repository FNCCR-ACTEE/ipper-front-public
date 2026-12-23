import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IdentiteHeaderComponent } from '@shared/components/identite-header/identite-header.component';
import { SiteHistoryFacade } from '@features/site-history/site-history.facade';
import { SiteHistoryStore } from '@features/site-history/site-history.store';
import { SiteHistoryComponent } from '@features/site-history/ui/site-history.component';

@Component({
  selector: 'ipper-site-history-page',
  imports: [IdentiteHeaderComponent, SiteHistoryComponent],
  providers: [SiteHistoryStore, SiteHistoryFacade],
  templateUrl: './site-history.page.html',
  styleUrl: './site-history.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHistoryPage {
  private readonly _facade = inject(SiteHistoryFacade);
  protected readonly selectedSite = this._facade.selectedSite;
}
