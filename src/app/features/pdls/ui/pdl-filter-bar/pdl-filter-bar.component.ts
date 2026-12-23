import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { PDL_FILTER_LABELS, PdlFilterKey } from '@features/pdls/pdl-filters.models';
import { PdlListFacade } from '@features/pdls/pdl-list.facade';
import { sameSelection, toSelection } from '@shared/tools/filter-sort.utils';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';

export const PDL_FILTER_BAR_ID = 'pdl-filter-bar';

@Component({
  selector: 'ipper-pdl-filter-bar',
  imports: [
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    IconEnergyComponent,
    LinkComponent,
    ListboxComponent,
    ListboxItemComponent,
  ],
  templateUrl: './pdl-filter-bar.component.html',
  styleUrl: './pdl-filter-bar.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    'aria-label': 'Filtres des points de livraison',
    '[id]': 'id',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closePanel()',
  },
})
export class PdlFilterBarComponent {
  private readonly _facade = inject(PdlListFacade);
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly id = PDL_FILTER_BAR_ID;
  protected readonly filters: { key: PdlFilterKey; label: string }[] = [
    { key: 'typeEnergie', label: PDL_FILTER_LABELS.TYPE_ENERGIE },
    { key: 'typeRattachement', label: PDL_FILTER_LABELS.TYPE_RATTACHEMENT },
  ];
  protected readonly activeFilters = this._facade.activeFilters;
  protected readonly energyOptions = this._facade.energyOptions;
  protected readonly typeRattachementOptions = this._facade.typeRattachementOptions;
  protected readonly resultsCount = this._facade.pdlListLength;
  protected readonly hasActiveFilters = this._facade.hasActiveFilters;
  protected readonly canSaveView = this._facade.canCreateView;
  protected readonly openFilter = signal<PdlFilterKey | null>(null);

  protected onDocumentClick(event: MouseEvent): void {
    if (!this._host.nativeElement.contains(event.target as Node)) {
      this.closePanel();
    }
  }

  protected closePanel(): void {
    this.openFilter.set(null);
  }

  protected toggle(key: PdlFilterKey): void {
    this.openFilter.update((current) => (current === key ? null : key));
  }

  protected onSelectionChange(key: PdlFilterKey, value: string[] | string | null): void {
    const selection = toSelection(value);
    if (!sameSelection(this.activeFilters()[key], selection)) {
      this._facade.patchFilters({ [key]: selection });
    }
  }

  protected clear(key: PdlFilterKey): void {
    this._facade.patchFilters({ [key]: [] });
  }

  protected clearAll(): void {
    this.closePanel();
    this._facade.clearFilters();
  }

  protected saveView(): void {
    void this._facade.saveView();
  }

  protected close(): void {
    this._facade.closeFiltersBar();
  }
}
