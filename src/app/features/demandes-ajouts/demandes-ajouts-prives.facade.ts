import { inject, Injectable } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalService } from '@shared/components/modal/modal.service';
import { FilterSortModalComponent } from '@shared/components/table-toolbar/modals/filter-sort-modal/filter-sort-modal.component';
import {
  FilterSortModalData,
  FilterSortModalResult,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { DemandesAjoutsListFacade } from './demandes-ajouts-list.facade';
import { DemandeAjoutOpStatut } from './demandes-ajouts.model';
import { DemandesAjoutsPrivesStore } from './demandes-ajouts-prives.store';

@Injectable()
export class DemandesAjoutsPrivesFacade implements DemandesAjoutsListFacade {
  private readonly _store = inject(DemandesAjoutsPrivesStore);
  private readonly _modalService = inject(ModalService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  public readonly searchLabel = 'Rechercher par numéro SIREN ou nom de collectivité';
  public readonly isLoading = this._store.isLoading;
  public readonly resultsCount = this._store.resultsCount;
  public readonly dataTable = this._store.dataTable;
  public readonly sortCount = this._store.sortCount;
  public readonly sortValue = this._store.sortValue;
  public readonly sortTogglesActive = this._store.sortTogglesActive;
  public readonly searchQuery = this._store.searchQuery;
  public readonly statutFilter = this._store.statutFilter;
  public readonly statutOptions = this._store.statutOptions;

  public setSearchQuery(query: string): void {
    this._store.setSearchQuery(query);
  }

  public setStatutFilter(statut: DemandeAjoutOpStatut | null): void {
    this._store.setStatutFilter(statut);
  }

  public setSimpleSorting(condition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (condition.active === null) {
      this._store.deleteSorting();
      return;
    }

    this._store.setSimpleSorting({
      active: condition.active,
      direction: condition.direction as SortDirection,
    });
  }

  public openDetail(userId: string): void {
    this._router.navigate([userId], { relativeTo: this._route });
  }

  public async openSortModal(): Promise<void> {
    const modalData: FilterSortModalData = {
      initialTab: 'sort',
      config: this._store.filterSortConfig(),
      currentFilters: this._store.filters(),
      currentSorts: this._store.sorts(),
    };

    const result = await this._modalService.open<FilterSortModalResult>({
      type: 'open',
      component: FilterSortModalComponent,
      size: 'large',
      data: modalData,
    });

    if (result) {
      this._store.setFilters(result.filters);
      this._store.setSorts(result.sorts);
    }
  }
}
