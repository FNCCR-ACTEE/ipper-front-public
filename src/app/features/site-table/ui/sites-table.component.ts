import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type {
  ActeeDataTableHeaderConfiguration,
  ActeeDataTableRowSizeFn,
} from '@shared/components/data-table/data-table.model';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, computed, inject } from '@angular/core';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { SiteTableFacade } from '@features/site-table/site-table.facade';
import { HPE_HEADER_TOOLTIP, SiteTableRow } from '@features/site-table/site-table.model';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { SurfacePipe } from '@shared/pipes/surface.pipe';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SitesEditTableComponent } from './edit/sites-edit-table/sites-edit-table.component';
import { SitesDeleteRibbonComponent } from './edit/sites-delete-ribbon/sites-delete-ribbon.component';
import { AdresseCellComponent } from './cells/adresse-cell/adresse-cell.component';
import { HpeCellComponent } from './cells/hpe-cell/hpe-cell.component';
import { UsageCellComponent } from './cells/usage-cell/usage-cell.component';
import { LocaliserCellComponent } from './cells/localiser-cell/localiser-cell.component';

@Component({
  selector: 'ipper-sites-table',
  imports: [
    ActeeDataTableComponent,
    AdresseCellComponent,
    CheckOverflowDirective,
    HpeCellComponent,
    LocaliserCellComponent,
    SurfacePipe,
    IconStatusComponent,
    TooltipDirective,
    SitesDeleteRibbonComponent,
    SitesEditTableComponent,
    UsageCellComponent,
    EmptyStateComponent,
    ButtonDirective,
    IconComponent,
  ],
  templateUrl: './sites-table.component.html',
  styleUrl: './sites-table.component.less',
})
export class SitesTableComponent {
  private readonly _facade = inject(SiteTableFacade);
  private readonly _editFacade = inject(SiteTableEditFacade);
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly inventoryLength = this._facade.inventoryLength;
  protected readonly displayedSites = this._facade.tableRows;
  protected readonly filteredSitesLength = this._facade.filteredSitesLength;
  protected readonly isEditMode = this._editFacade.isEditMode;
  protected readonly showEditTable = this._editFacade.showEditTable;
  protected readonly selectedSite = this._facade.selectedSite;
  protected readonly loading = this._facade.isInitialLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;
  protected readonly canRead = this._facade.canRead;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly headersConfig: ActeeDataTableHeaderConfiguration[] = [
    { title: '' },
    { title: 'Sites' },
    { title: 'Commune' },
    { title: 'Adresse' },
    { title: 'Usage' },
    {
      title: 'Performance énergétique',
      tooltip: HPE_HEADER_TOOLTIP,
    },
    { title: 'Surface', tooltip: 'Surface de plancher' },
    { title: '' },
  ];

  protected readonly tableData = computed(() =>
    this.displayedSites().map((site) => ({
      id: site.id,
      data: site,
      isExpanded: site.isExpanded,
      isSubRow: site.isSubRow,
      isError: site.notLocated && !site.isSubRow,
    })),
  );

  protected readonly estimatedRowSize: ActeeDataTableRowSizeFn<SiteTableRow> = (row) =>
    // Seul réglage de hauteur de la table : hauteur visible + 6px de gap.
    // Ligne 42px, sous-ligne 44px.
    row.isSubRow === true ? 44 : 42;

  protected getVerifiedTooltip(verified: 'verified' | 'pending' | 'missing'): string {
    return this._facade.getVerifiedTooltip(verified);
  }

  protected openSite(rowId: string | number): void {
    this._facade.openSite(rowId);
  }

  protected goToLocateSite(siteId: string): void {
    this._facade.goToLocateSite(siteId);
  }

  protected toggleBatiments(siteId: string): void {
    this._facade.toggleBatiments(siteId);
  }

  protected updateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }

  protected hpeTooltipForSitesTable(niveau: NiveauHpe): string {
    return this._facade.hpeTooltipForSitesTable(niveau);
  }

  protected hpeTooltipTitleForSitesTable(niveau: NiveauHpe): string {
    return this._facade.hpeTooltipTitleForSitesTable(niveau);
  }

  protected goToCreateSite(): void {
    this._facade.goToCreateSite();
  }
}
