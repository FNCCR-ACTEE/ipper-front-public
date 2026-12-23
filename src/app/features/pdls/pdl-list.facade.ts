import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import {
  PDLS_VIEW_FILTERS_ENTITY,
  ViewFilters,
} from '@domains/view-filters/view-filters.model';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { ManageFilterViewsFacade } from '@features/manage-filter-views/manage-filter-views.facade';
import {
  ALL_PDLS_VIEW,
  PDL_TYPE_RATTACHEMENT_PARAM,
  PdlFiltersState,
} from '@features/pdls/pdl-filters.models';
import {
  isTypeRattachement,
  pdlFiltersToConditions,
} from '@features/pdls/pdl-filters.utils';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  SaveFilteredViewComponent,
  SaveFilteredViewModalResult,
} from '@shared/components/table-toolbar/modals/save-filtered-view/save-filtered-view.component';
import { SortDirection } from '@shared/types/filter-sort.types';
import { PdlListStore } from './pdl-list.store';

@Injectable()
export class PdlListFacade {
  private readonly _pdlListStore = inject(PdlListStore);
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _viewFiltersStore = inject(ViewFiltersStore);
  private readonly _opStore = inject(OpStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _modalService = inject(ModalService);
  private readonly _notification = inject(NotificationService);
  private readonly _manageFilterViewsFacade = inject(ManageFilterViewsFacade);
  private readonly _selectedViewId = signal(ALL_PDLS_VIEW.value);
  private readonly _isFiltersBarOpen = signal(false);

  public readonly searchQuery = this._pdlListStore.searchQuery;
  public readonly filteredPdlList = this._pdlListStore.filteredPdlList;
  public readonly typeEnergiesValue = this._pdlListStore.typeEnergiesValue;
  public readonly pdlLength = this._pdlListStore.pdlLength;
  public readonly inventoryLength = this._pdlListStore.inventoryLength;
  public readonly pdlListResourceIsLoading = this._pdlListStore.pdlListResourceIsLoading;
  public readonly sortValue = this._pdlListStore.sortValue;
  public readonly sortTogglesActive = this._pdlListStore.sortTogglesActive;
  public readonly canRead = this._pdlListStore.canRead;
  public readonly canWrite = this._pdlListStore.canWrite;
  public readonly pdlListLength = this._pdlListStore.pdlListLength;
  public readonly activeFilters = this._pdlListStore.activeFilters;
  public readonly hasActiveFilters = this._pdlListStore.hasActiveFilters;
  public readonly energyOptions = this._pdlListStore.energyOptions;
  public readonly typeRattachementOptions = this._pdlListStore.typeRattachementOptions;
  public readonly viewOptions = this._pdlListStore.viewOptions;
  public readonly exportLoading = this._pdlListStore.exportLoading;
  public readonly selectedViewId = this._selectedViewId.asReadonly();
  public readonly isFiltersBarOpen = this._isFiltersBarOpen.asReadonly();
  public readonly canCreateView = computed(
    () => this.selectedViewId() === ALL_PDLS_VIEW.value && this.hasActiveFilters(),
  );

  constructor() {
    this._applyRequestedTypeRattachement();

    effect(() => {
      const viewId = this._selectedViewId();
      const isStillOffered =
        viewId === ALL_PDLS_VIEW.value ||
        this._pdlListStore.isViewFiltersLoading() ||
        this._pdlListStore.displayedViewFilters().some(({ id }) => id === viewId);
      if (!isStillOffered) {
        untracked(() => this._applyView(ALL_PDLS_VIEW.value));
      }
    });
  }

  public setSearchQuery(query: string): void {
    this._pdlListStore.setSearchQuery(query);
  }

  public onAddPdl(): void {
    this._navigation.goTo(IpperRoutes.PDL_CREATION);
  }

  public setSimpleSorting(simpleSortCondition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (simpleSortCondition.active === null) {
      this._pdlListStore.deleteSorting();
    } else {
      this._pdlListStore.setSorting({
        active: simpleSortCondition.active,
        direction: simpleSortCondition.direction as SortDirection,
      });
    }
  }

  public patchFilters(patch: Partial<PdlFiltersState>): void {
    this._pdlListStore.setFilterConditions(
      pdlFiltersToConditions({ ...this.activeFilters(), ...patch }),
    );
  }

  public clearFilters(): void {
    this._pdlListStore.setFilterConditions([]);
  }

  public toggleFiltersBar(): void {
    this._isFiltersBarOpen.update((isOpen) => !isOpen);
  }

  public closeFiltersBar(): void {
    this._isFiltersBarOpen.set(false);
  }

  public selectView(viewId: string | null): void {
    if (viewId !== null && viewId !== this._selectedViewId()) {
      this._applyView(viewId);
    }
  }

  public async saveView(): Promise<void> {
    const result = await this._modalService.open<SaveFilteredViewModalResult>({
      type: 'open',
      component: SaveFilteredViewComponent,
      title: 'Sauvegarder cette vue',
    });
    if (!result) return;

    const filters = {
      entity: PDLS_VIEW_FILTERS_ENTITY,
      filters: this._pdlListStore.filters(),
      sort: this._pdlListStore.sorts(),
    };
    const response = await this._viewFiltersStore.create({
      name: result.name,
      icon: result.icon,
      opId: this._opStore.selectedOpId() ?? '',
      id: '',
      filters,
    });
    if (response.status === 'success') {
      this._applyView(response.value.id, filters);
    } else {
      this._notification.error({
        description: "La vue n'a pas pu être sauvegardée. Veuillez réessayer.",
      });
    }
  }

  public manageViews(): void {
    void this._manageFilterViewsFacade.open();
  }

  public async downloadExport(): Promise<void> {
    try {
      await this._pdlsStore.launchExport(this._pdlListStore.exportFilters());
    } catch {
      this._notification.error({
        description: "L'export des points de livraison a échoué. Veuillez réessayer.",
      });
    }
  }

  public openPdlDetails(pdlId: string | null): void {
    this._pdlListStore.setSelectedPdl(pdlId);
    const selectedPdlId = this._pdlListStore.selectedPdlId();
    if (selectedPdlId) {
      this._navigation.navigate(['pdl', selectedPdlId, 'identite']);
    }
  }

  private _applyRequestedTypeRattachement(): void {
    const requested = this._route.snapshot.queryParamMap.get(PDL_TYPE_RATTACHEMENT_PARAM);
    if (isTypeRattachement(requested)) {
      this.patchFilters({ typeRattachement: [requested] });
      this._isFiltersBarOpen.set(true);
    }
    if (requested !== null) {
      void this._router.navigate([], {
        relativeTo: this._route,
        queryParams: { [PDL_TYPE_RATTACHEMENT_PARAM]: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  private _applyView(
    viewId: string,
    filters: ViewFilters['filters'] | undefined = this._pdlListStore
      .viewFilters()
      .find(({ id }) => id === viewId)?.filters,
  ): void {
    this._selectedViewId.set(viewId);
    this._pdlListStore.setFilterConditions(filters?.filters ?? []);
    if (filters?.sort.length) {
      this._pdlListStore.setSortConditions(filters.sort);
    } else {
      this._pdlListStore.deleteSorting();
    }
  }
}
