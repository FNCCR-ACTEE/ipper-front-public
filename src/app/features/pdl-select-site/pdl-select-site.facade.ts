import { computed, inject, Injectable } from '@angular/core';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { SiteStore } from '@domains/sites/sites.store';
import { PdlSelectSiteStore } from './pdl-select-site.store';

@Injectable()
export class PdlSelectSiteFacade {
  private readonly _pdlSelectSiteStore = inject(PdlSelectSiteStore);
  private readonly _pdlFormService = inject(PdlSignalFormService);
  private readonly _siteStore = inject(SiteStore);

  public readonly searchQuery = this._pdlSelectSiteStore.searchQuery;
  public readonly allSites = this._pdlSelectSiteStore.allSites;
  public readonly displayedSites = this._pdlSelectSiteStore.filteredSites;
  public readonly resultsCount = this._pdlSelectSiteStore.resultsCount;
  public readonly isSitesLoading = this._pdlSelectSiteStore.isSitesLoading;
  public readonly scrollToSelected = this._pdlSelectSiteStore.scrollToSelected;

  public readonly selectedSiteIds = computed(() =>
    this._pdlFormService.model().distribution.items.map((item) => item.siteId),
  );

  public readonly selectedSites = computed(() => {
    const ids = this.selectedSiteIds();
    return this.allSites()
      .filter((site) => ids.includes(site.id))
      .map((site) => ({ id: site.id, nom: site.nom ?? '' }));
  });

  public isSiteSelected(id: string): boolean {
    return this.selectedSiteIds().includes(id);
  }

  public setSearchQuery(query: string): void {
    this._pdlSelectSiteStore.setSearchQuery(query);
  }

  public toggleSiteSelection(id: string): void {
    if (this.isSiteSelected(id)) {
      this._pdlFormService.removeSiteFromDistribution(id);
    } else {
      this._siteStore.setSelectedSiteId(id);
      this._pdlFormService.addSiteToDistribution(id);
    }
    if (this.scrollToSelected()) {
      this._pdlSelectSiteStore.toggleScrollToSelected();
    }
  }
}
