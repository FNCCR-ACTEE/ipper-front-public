import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { SiteTableNotLocatedStore } from '@features/site-table-not-located/site-table-not-located.store';
import { HpeUtils } from '@shared/tools/hpe.utils';
import { SortDirection } from '@shared/types/filter-sort.types';

@Injectable()
export class SiteTableNotLocatedFacade {
  private readonly _siteTableSignalStore = inject(SiteTableNotLocatedStore);
  private readonly _router = inject(Router);
  private readonly _navigation = inject(NavigationService);
  public readonly isInitialLoading = this._siteTableSignalStore.isInitialLoading;
  public readonly inventoryLength = this._siteTableSignalStore.inventoryLength;
  public readonly tableRows = this._siteTableSignalStore.tableRows;
  public readonly selectedSite = this._siteTableSignalStore.selectedSite;
  public readonly sortValue = this._siteTableSignalStore.sortValue;
  public readonly sortTogglesActive = this._siteTableSignalStore.sortTogglesActive;
  public readonly canRead = this._siteTableSignalStore.canRead;
  public readonly hasSitesNotLocated = this._siteTableSignalStore.hasSitesNotLocated;
  public readonly headersConfig = this._siteTableSignalStore.headersConfig;

  public toggleBatiments(siteId: string): void {
    if (this._siteTableSignalStore.isSiteExpanded(siteId)) {
      this._siteTableSignalStore.closeExpandedSite(siteId);
    } else {
      this._siteTableSignalStore.selectSite(siteId);
    }
  }

  public openSite(rowId: string | number): void {
    const site = this.tableRows().find((row) => row.id === rowId);
    if (!site || !this.canRead()) {
      return;
    }
    if (site.isSubRow) {
      this._router.navigate(['app', site.op, 'sites', site.siteId, 'batiment', site.id]);
    } else {
      this._router.navigate(['app', site.op, 'sites', site.id, 'identite']);
    }
  }

  public goToLocateSite(siteId: string): void {
    this._navigation.navigate(['localiser-sites'], { selectedSite: siteId });
  }

  public setSimpleSorting(simpleSortCondition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (simpleSortCondition.active === null) {
      this._siteTableSignalStore.deleteSorting();
    } else {
      this._siteTableSignalStore.setSorting({
        active: simpleSortCondition.active,
        direction: simpleSortCondition.direction as SortDirection,
      });
    }
  }

  public hpeTooltipForSitesTable(niveau: NiveauHpe): string {
    return HpeUtils.getHpeTooltip(niveau);
  }

  public getVerifiedTooltip(verified: 'verified' | 'pending' | 'missing'): string {
    switch (verified) {
      case 'verified':
        return 'Site vérifié';

      case 'pending':
        return 'Site non vérifié';

      default:
        return 'Données obligatoires manquantes';
    }
  }
}
