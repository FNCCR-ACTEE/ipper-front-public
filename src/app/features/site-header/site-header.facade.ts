import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import { SITES_VIEW_FILTERS_ENTITY } from '@domains/view-filters/view-filters.model';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { ManageFilterViewsFacade } from '@features/manage-filter-views/manage-filter-views.facade';
import { SiteHeaderStore } from '@features/site-header/site-header.store';
import {
  NOT_LOCATED_EDIT_MESSAGE,
  SITE_HEADER_ALL_SITES_FILTER,
  SITE_HEADER_NOT_LOCATED_FILTER,
  SiteHeaderSelectedFilter,
} from '@features/site-header/site-header.models';
import {
  getActiveTableStore,
  resetTableFilters,
  toSelectedFilter,
} from '@features/site-header/site-header.utils';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import {
  conditionsToMapFilters,
  countActiveMapFilterCategories,
  normalizeSitesFilterConditions,
} from '@features/sites-filters/sites-filters.utils';
import { ModalService } from '@shared/components/modal/modal.service';
import { SaveFilteredViewComponent } from '@shared/components/table-toolbar/modals/save-filtered-view/save-filtered-view.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { FilterCondition } from '@shared/types/filter-sort.types';

@Injectable()
export class SiteHeaderFacade {
  private readonly _store = inject(SiteHeaderStore);
  private readonly _siteStore = inject(SiteStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _editFacade = inject(SiteTableEditFacade);
  private readonly _viewFiltersStore = inject(ViewFiltersStore);
  private readonly _opStore = inject(OpStore);
  private readonly _modalService = inject(ModalService);
  private readonly _manageFilterViewsFacade = inject(ManageFilterViewsFacade);
  private readonly _selectedFilterId = signal<string>(SITE_HEADER_ALL_SITES_FILTER.value);
  private readonly _isFiltersBarOpen = signal(false);
  private readonly _activeTableStore = computed(() =>
    getActiveTableStore(this.selectedFilter(), this._store.tableStores),
  );

  public readonly filterList = computed(() =>
    this.isMapActive()
      ? this._store
          .filterList()
          .filter(({ value }) => value !== SITE_HEADER_NOT_LOCATED_FILTER.value)
      : this._store.filterList(),
  );
  public readonly selectedFilterId = this._selectedFilterId.asReadonly();
  public readonly selectedFilter = computed<SiteHeaderSelectedFilter>(() =>
    toSelectedFilter(this._selectedFilterId()),
  );
  public readonly inventoryLength = this._store.inventoryLength;
  public readonly searchQuery = computed(() => this._activeTableStore().searchQuery());
  public readonly displayedSitesCount = computed(() =>
    this._activeTableStore().filteredSitesLength(),
  );
  public readonly displayedSiteIds = computed(() =>
    this._activeTableStore().filteredSiteIds(),
  );
  public readonly isNarrowed = computed(() =>
    this._activeTableStore().hasActiveFilters(),
  );
  public readonly filterConditions = computed(() => this._activeTableStore().filters());
  public readonly canRead = computed(() => this._activeTableStore().canRead());
  public readonly hasActiveFilters = computed(
    () =>
      countActiveMapFilterCategories(conditionsToMapFilters(this.filterConditions())) > 0,
  );
  public readonly canCreateView = computed(
    () => this.selectedFilter() !== 'custom' && this.hasActiveFilters(),
  );
  public readonly isFiltersBarOpen = this._isFiltersBarOpen.asReadonly();

  public readonly isEditMode = this._editFacade.isEditMode;
  public readonly showEditBanner = this._editFacade.showBanner;
  public readonly saveState = this._editFacade.saveState;
  public readonly minutesSinceLastSave = this._editFacade.minutesSinceLastSave;
  public readonly canWrite = this._editFacade.canWrite;
  public readonly canEdit = computed(
    () => this._editFacade.canEdit() && this.selectedFilter() !== 'not-located',
  );
  public readonly editDisabledReason = computed<string | null>(() => {
    if (!this._editFacade.canWrite()) return NO_PERMISSION_MESSAGE;
    if (this.selectedFilter() === 'not-located') return NOT_LOCATED_EDIT_MESSAGE;
    return null;
  });

  public readonly isMapActive = computed<number>(() =>
    this._navigation.isRouteActive([IpperRoutes.SITES, IpperRoutes.CARTE]) ? 1 : 0,
  );

  constructor() {
    effect(() => {
      const filterId = this._selectedFilterId();
      const selectedFilter = toSelectedFilter(filterId);
      if (selectedFilter === 'all') return;
      const isStillOffered =
        selectedFilter === 'not-located'
          ? !this.isMapActive() &&
            (this._store.isSitesLoading() || this._store.hasSitesNotLocated())
          : this._store.isViewFiltersLoading() ||
            this._store.displayedSitesViewFilters().some(({ id }) => id === filterId);
      if (!isStillOffered) {
        untracked(() => this._applyFilter(SITE_HEADER_ALL_SITES_FILTER.value));
      }
    });
  }

  public setSearchQuery(query: string): void {
    this._activeTableStore().setSearchQuery(query);
  }

  public setFilterConditions(conditions: FilterCondition[]): void {
    this._activeTableStore().setFilterConditions(conditions);
  }

  public toggleFiltersBar(): void {
    this._isFiltersBarOpen.update((isOpen) => !isOpen);
  }

  public closeFiltersBar(): void {
    this._isFiltersBarOpen.set(false);
  }

  public clearFilters(): void {
    this.setFilterConditions([]);
  }

  public async saveView(): Promise<void> {
    const result = await this._modalService.open<{ name: string; icon: string }>({
      type: 'open',
      component: SaveFilteredViewComponent,
      title: 'Sauvegarder cette vue',
    });
    if (!result) return;

    const viewFilters = {
      entity: SITES_VIEW_FILTERS_ENTITY,
      filters: this.filterConditions(),
      sort: this._activeTableStore().sorts(),
    };
    const response = await this._viewFiltersStore.create({
      name: result.name,
      icon: result.icon,
      opId: this._opStore.selectedOpId() ?? '',
      id: '',
      filters: viewFilters,
    });
    if (response.status === 'success') {
      this._applyFilter(response.value.id, viewFilters);
    }
  }

  public async selectFilter(value: string | null): Promise<boolean> {
    if (value === null || value === this._selectedFilterId()) return true;
    if (
      toSelectedFilter(value) === 'not-located' &&
      !(await this._editFacade.exitEditMode())
    ) {
      return false;
    }
    this._applyFilter(value);
    return true;
  }

  public enterEditMode(): void {
    if (!this.canEdit()) return;
    if (this.isMapActive()) this._navigation.navigate([IpperRoutes.SITES]);
    this._editFacade.enterEditMode();
  }

  public async exitEditMode(): Promise<void> {
    await this._editFacade.exitEditMode();
  }

  public downloadExport(): void {
    this._siteStore.launchExport();
  }

  public createSite(): void {
    this._navigation.goTo(IpperRoutes.SITE_CREATION);
  }

  public createView(): void {
    void this.saveView();
  }

  public manageViews(): void {
    void this._manageFilterViewsFacade.open();
  }

  public goToTable(): Promise<boolean> {
    return this._switchTab([IpperRoutes.SITES], 0);
  }

  public goToMap(): Promise<boolean> {
    return this._switchTab([IpperRoutes.SITES, IpperRoutes.CARTE], 1);
  }

  private async _switchTab(route: string[], tabIndex: number): Promise<boolean> {
    if (this.isMapActive() === tabIndex) return true;
    if (!(await this._editFacade.exitEditMode())) return false;
    this._navigation.navigate(route);
    return true;
  }

  private _applyFilter(
    filterId: string,
    viewFilters = this._store.sitesViewFilters().find(({ id }) => id === filterId)
      ?.filters,
  ): void {
    const wasNotLocated = this.selectedFilter() === 'not-located';
    this._selectedFilterId.set(filterId);
    const isNotLocated = this.selectedFilter() === 'not-located';
    const activeTableStore = this._activeTableStore();

    if (this.selectedFilter() === 'custom') {
      activeTableStore.setFilterConditions(
        normalizeSitesFilterConditions(viewFilters?.filters ?? []),
      );
      activeTableStore.setSortConditions(viewFilters?.sort ?? []);
    } else {
      resetTableFilters(activeTableStore);
    }

    if (wasNotLocated !== isNotLocated) {
      const abandonedTableStore = isNotLocated
        ? this._store.tableStores.located
        : this._store.tableStores.notLocated;
      resetTableFilters(abandonedTableStore);
      abandonedTableStore.setSearchQuery('');
    }
  }
}
