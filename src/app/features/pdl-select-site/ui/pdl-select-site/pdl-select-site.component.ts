import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type {
  ActeeDataTableDataConfiguration,
  ActeeDataTableHeaderConfiguration,
} from '@shared/components/data-table/data-table.model';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { ChipComponent } from '@shared/components/forms/chips-input/chip/chip.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { Component, computed, inject } from '@angular/core';
import { NgPlural, NgPluralCase } from '@angular/common';
import { SurfacePipe } from '@shared/pipes/surface.pipe';
import { PdlSelectSiteFacade } from '../../pdl-select-site.facade';
import { PdlSelectSiteSearchComponent } from '../pdl-select-site-search/pdl-select-site-search.component';

@Component({
  selector: 'ipper-pdl-select-site',
  templateUrl: './pdl-select-site.component.html',
  styleUrl: './pdl-select-site.component.less',
  imports: [
    ActeeDataTableComponent,
    SurfacePipe,
    SpinnerComponent,
    CheckboxComponent,
    PdlSelectSiteSearchComponent,
    NgPlural,
    NgPluralCase,
    ChipComponent,
  ],
})
export class PdlSelectSiteComponent {
  private readonly _pdlSelectSiteFacade = inject(PdlSelectSiteFacade);

  protected readonly filteredSites = this._pdlSelectSiteFacade.displayedSites;
  protected readonly isLoading = this._pdlSelectSiteFacade.isSitesLoading;

  protected readonly headersConfig = computed<ActeeDataTableHeaderConfiguration[]>(() => [
    { title: `Sites (${this.filteredSites().length ?? 0})`, width: '20rem' },
    { title: 'Commune', width: '10.5rem' },
    { title: 'Adresse', width: '14rem' },
    { title: 'Usage', width: '8.75rem' },
    { title: 'Surface plancher', width: '8.75rem' },
  ]);

  protected readonly tableData = computed<ActeeDataTableDataConfiguration[]>(() =>
    this.filteredSites().map((site) => ({
      id: site.id,
      data: site,
    })),
  );

  protected readonly selectedSiteIds = this._pdlSelectSiteFacade.selectedSiteIds;
  protected readonly selectedSites = this._pdlSelectSiteFacade.selectedSites;

  protected isSelected(id: string | number): boolean {
    return this._pdlSelectSiteFacade.isSiteSelected(id.toString());
  }

  protected onToggleSiteId(id: string | number): void {
    this._pdlSelectSiteFacade.toggleSiteSelection(id.toString());
  }

  protected removeSite(id: string): void {
    this._pdlSelectSiteFacade.toggleSiteSelection(id);
  }
}
