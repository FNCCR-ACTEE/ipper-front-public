import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { PdlListFacade } from '@features/pdls/pdl-list.facade';
import {
  PDL_FILTER_BAR_ID,
  PdlFilterBarComponent,
} from '@features/pdls/ui/pdl-filter-bar/pdl-filter-bar.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FilterSelectComponent } from '@shared/components/filter-select/filter-select.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'ipper-pdl-header',
  imports: [
    ButtonDirective,
    FilterSelectComponent,
    IconComponent,
    InputComponent,
    PdlFilterBarComponent,
    TooltipDirective,
  ],
  templateUrl: './pdl-header.component.html',
  styleUrl: './pdl-header.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlHeaderComponent {
  private readonly _facade = inject(PdlListFacade);
  private readonly _injector = inject(Injector);
  private readonly _searchField = viewChild(InputComponent, { read: ElementRef });
  private readonly _isSearchOpen = signal(false);

  protected readonly NO_PERMISSION_MESSAGE = NO_PERMISSION_MESSAGE;
  protected readonly FILTER_BAR_ID = PDL_FILTER_BAR_ID;
  protected readonly inventoryLength = this._facade.inventoryLength;
  protected readonly pdlListLength = this._facade.pdlListLength;
  protected readonly searchQuery = this._facade.searchQuery;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly viewOptions = this._facade.viewOptions;
  protected readonly selectedViewId = this._facade.selectedViewId;
  protected readonly canCreateView = this._facade.canCreateView;
  protected readonly isFiltersBarOpen = this._facade.isFiltersBarOpen;
  protected readonly hasActiveFilters = this._facade.hasActiveFilters;
  protected readonly exportLoading = this._facade.exportLoading;
  protected readonly isSearchExpanded = computed(
    () => this._isSearchOpen() || this.searchQuery().length > 0,
  );

  protected openSearch(): void {
    this._isSearchOpen.set(true);
    this._focusSearchField();
  }

  protected setSearchQuery(query: string): void {
    this._facade.setSearchQuery(query);
  }

  protected clearSearch(): void {
    this._isSearchOpen.set(true);
    this._facade.setSearchQuery('');
    this._focusSearchField();
  }

  protected collapseSearchIfEmpty(): void {
    this._isSearchOpen.set(false);
  }

  protected closeSearch(): void {
    this._facade.setSearchQuery('');
    this._isSearchOpen.set(false);
  }

  protected selectView(viewId: string | null): void {
    this._facade.selectView(viewId);
  }

  protected createView(): void {
    void this._facade.saveView();
  }

  protected manageViews(): void {
    this._facade.manageViews();
  }

  protected toggleFiltersBar(): void {
    this._facade.toggleFiltersBar();
  }

  protected addPdl(): void {
    this._facade.onAddPdl();
  }

  protected downloadExport(): void {
    void this._facade.downloadExport();
  }

  private _focusSearchField(): void {
    afterNextRender(
      () => this._searchField()?.nativeElement.querySelector('input')?.focus(),
      { injector: this._injector },
    );
  }
}
