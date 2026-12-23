import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SiteTableNotLocatedFacade } from '@features/site-table-not-located/site-table-not-located.facade';
import { OpStore } from '@domains/op/op.store';
import { AdresseCellComponent } from '@features/site-table/ui/cells/adresse-cell/adresse-cell.component';
import { UsageCellComponent } from '@features/site-table/ui/cells/usage-cell/usage-cell.component';
import { LocaliserCellComponent } from '@features/site-table/ui/cells/localiser-cell/localiser-cell.component';

@Component({
  selector: 'ipper-sites-not-located-table',
  imports: [
    ActeeDataTableComponent,
    IconStatusComponent,
    TooltipDirective,
    AdresseCellComponent,
    LocaliserCellComponent,
    UsageCellComponent,
  ],
  templateUrl: './sites-not-located-table.component.html',
  styleUrl: './sites-not-located-table.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitesNotLocatedTableComponent {
  private readonly _facade = inject(SiteTableNotLocatedFacade);
  private readonly _opStore = inject(OpStore);

  protected readonly inventoryLength = this._facade.inventoryLength;
  protected readonly displayedSites = this._facade.tableRows;
  protected readonly selectedSite = this._facade.selectedSite;
  protected readonly preferredOp = this._opStore.selectedOpData;
  protected readonly loading = this._facade.isInitialLoading;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortTogglesActive = this._facade.sortTogglesActive;
  protected readonly headersConfig: ActeeDataTableHeaderConfiguration[] = [
    { title: '' },
    { title: 'Sites' },
    { title: 'Commune' },
    { title: 'Adresse' },
    { title: 'Usage' },
    { title: 'Parcelle(s)' },
    { title: '' },
  ];

  protected readonly tableData = computed(() =>
    this.displayedSites().map((site) => ({
      id: site.id,
      data: site,
      isExpanded: site.isExpanded,
      isSubRow: site.isSubRow,
      isError: true,
    })),
  );

  protected getVerifiedTooltip(verified: 'verified' | 'pending' | 'missing'): string {
    return this._facade.getVerifiedTooltip(verified);
  }

  protected openSite(rowId: string | number): void {
    this._facade.openSite(rowId);
  }

  protected goToLocateSite(siteId: string): void {
    this._facade.goToLocateSite(siteId);
  }

  protected updateSorting(event: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    this._facade.setSimpleSorting(event);
  }
}
