import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteTableFacade } from '@features/site-table/site-table.facade';
import { SiteTableNotLocatedFacade } from '@features/site-table-not-located/site-table-not-located.facade';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { SiteTableEditStore } from '@features/site-table/edit/site-table-edit.store';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { SiteTableEditFormService } from '@features/site-table/edit/site-table-edit-form.service';
import { SiteTableNotLocatedStore } from '@features/site-table-not-located/site-table-not-located.store';
import { SiteHeaderStore } from '@features/site-header/site-header.store';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { provideSitesManageFilterViews } from '@features/site-header/site-header.providers';
import { SiteHeaderComponent } from '@features/site-header/ui/site-header.component';
import { SitesFiltersFacade } from '@features/sites-filters/sites-filters.facade';
import { SitesFiltersForm } from '@features/sites-filters/sites-filters.form';
import { SitesFiltersStore } from '@features/sites-filters/sites-filters.store';

@Component({
  selector: 'ipper-sites',
  imports: [RouterOutlet, SiteHeaderComponent],
  providers: [
    SiteTableStore,
    SiteTableNotLocatedStore,
    SiteTableFacade,
    SiteTableNotLocatedFacade,
    SiteTableEditStore,
    SiteTableEditFormService,
    SiteTableEditFacade,
    SiteHeaderStore,
    SiteHeaderFacade,
    provideSitesManageFilterViews(),
    SitesFiltersForm,
    SitesFiltersStore,
    SitesFiltersFacade,
  ],
  templateUrl: './sites.page.html',
  styleUrl: './sites.page.less',
})
export class SitesPage {}
