import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { EditModeLeavable } from '@features/site-table/edit/site-table-edit.guard';
import { SitesTableComponent } from '@features/site-table/ui/sites-table.component';
import { SitesNotLocatedTableComponent } from '@features/site-table-not-located/ui/sites-not-located-table.component';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';

@Component({
  selector: 'ipper-sites-wrapper',
  templateUrl: './sites-wrapper.component.html',
  styleUrl: './sites-wrapper.component.less',
  imports: [SitesTableComponent, SitesNotLocatedTableComponent, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitesWrapperComponent implements EditModeLeavable {
  private readonly _siteHeaderFacade = inject(SiteHeaderFacade);
  private readonly _editFacade = inject(SiteTableEditFacade);

  protected readonly showNotLocatedTable = computed(
    () => this._siteHeaderFacade.selectedFilter() === 'not-located',
  );

  public leaveEditMode(): Promise<boolean> {
    return this._editFacade.exitEditMode();
  }
}
