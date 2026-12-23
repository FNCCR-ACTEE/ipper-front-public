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
import { BreakpointObserver } from '@angular/cdk/layout';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import {
  SITES_FILTER_BAR_ID,
  SitesFilterBarComponent,
} from '@features/sites-filters/ui/sites-filter-bar/sites-filter-bar.component';
import { FilterSelectComponent } from '@shared/components/filter-select/filter-select.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  TabSwitchAction,
  TabSwitchComponent,
} from '@shared/components/tab-switch/tab-switch.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';

const COMPACT_HEADER_MEDIA_QUERY = '(max-width: 1279.98px)';

@Component({
  selector: 'ipper-site-header',
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IconComponent,
    TabSwitchComponent,
    FilterSelectComponent,
    TooltipDirective,
    InputComponent,
    ButtonDirective,
    SitesFilterBarComponent,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    PopoverDirective,
    BadgeComponent,
  ],
})
export class SiteHeaderComponent {
  private readonly _facade = inject(SiteHeaderFacade);
  private readonly _injector = inject(Injector);
  private readonly _searchField = viewChild(InputComponent, { read: ElementRef });

  protected readonly NO_PERMISSION_MESSAGE = NO_PERMISSION_MESSAGE;
  protected readonly FILTER_BAR_ID = SITES_FILTER_BAR_ID;
  protected readonly isFiltersBarOpen = this._facade.isFiltersBarOpen;
  protected readonly hasActiveFilters = this._facade.hasActiveFilters;

  protected readonly popoverPositions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 4,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4,
    },
  ];

  protected toggle(popover: PopoverDirective): void {
    if (popover.isOpen()) {
      popover.close();
    } else {
      popover.open();
    }
  }

  protected toggleFiltersBar(): void {
    this._facade.toggleFiltersBar();
  }
  protected readonly searchQuery = this._facade.searchQuery;
  protected readonly displayedSitesCount = this._facade.displayedSitesCount;
  protected readonly inventoryLength = this._facade.inventoryLength;
  protected readonly canRead = this._facade.canRead;
  protected readonly isEditMode = this._facade.isEditMode;
  protected readonly canEdit = this._facade.canEdit;
  protected readonly editDisabledReason = this._facade.editDisabledReason;

  protected readonly canWrite = this._facade.canWrite;

  protected downloadExport(): void {
    this._facade.downloadExport();
  }

  protected createSite(): void {
    this._facade.createSite();
  }

  protected exitEditMode(): void {
    void this._facade.exitEditMode();
  }

  protected enterEditMode(): void {
    this._facade.enterEditMode();
  }

  private readonly _isSearchOpen = signal(false);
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

  private _focusSearchField(): void {
    afterNextRender(
      () => this._searchField()?.nativeElement.querySelector('input')?.focus(),
      { injector: this._injector },
    );
  }

  protected readonly isCompact = toSignal(
    inject(BreakpointObserver)
      .observe(COMPACT_HEADER_MEDIA_QUERY)
      .pipe(map(({ matches }) => matches)),
    { initialValue: false },
  );

  protected readonly actions: TabSwitchAction[] = [
    {
      label: 'Vue tableau',
      icon: 'table',
      action: () => this._facade.goToTable(),
    },
    {
      label: 'Vue carte',
      icon: 'map',
      action: () => this._facade.goToMap(),
    },
  ];

  protected readonly isMapActive = this._facade.isMapActive;
  protected readonly filters = this._facade.filterList;
  protected readonly selectedFilter = this._facade.selectedFilterId;
  protected readonly canCreateView = this._facade.canCreateView;

  protected selectFilter(value: string | null): void {
    void this._facade.selectFilter(value);
  }

  protected createView(): void {
    this._facade.createView();
  }

  protected manageViews(): void {
    this._facade.manageViews();
  }
}
