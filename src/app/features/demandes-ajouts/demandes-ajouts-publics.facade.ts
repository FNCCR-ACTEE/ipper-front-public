import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ModalService } from '@shared/components/modal/modal.service';
import { FilterSortModalComponent } from '@shared/components/table-toolbar/modals/filter-sort-modal/filter-sort-modal.component';
import {
  FilterCondition,
  FilterSortModalData,
  FilterSortModalResult,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { DemandesAjoutsListFacade } from './demandes-ajouts-list.facade';
import { DemandeAjoutOpRow, DemandeAjoutOpStatut } from './demandes-ajouts.model';
import { DemandesAjoutsPublicsStore } from './demandes-ajouts-publics.store';

@Injectable()
export class DemandesAjoutsPublicsFacade implements DemandesAjoutsListFacade {
  private readonly _store = inject(DemandesAjoutsPublicsStore);
  private readonly _modalService = inject(ModalService);
  private readonly _notification = inject(NotificationService);

  public readonly searchLabel =
    'Rechercher par numéro SIREN, nom du demandeur ou nom de collectivité';
  public readonly isLoading = this._store.isLoading;
  public readonly resultsCount = this._store.resultsCount;
  public readonly dataTable = this._store.dataTable;
  public readonly filterCount = this._store.filterCount;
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

  public async acceptDemande(row: DemandeAjoutOpRow): Promise<void> {
    const result = await this._store.acceptDemande(row.id);
    if (result === 'success') {
      this._notification.success({
        description: `La demande d'ajout de ${row.collectivite} a été ajoutée avec succès.`,
      });
      return;
    }
    if (result === 'error') {
      this._notification.error({
        description: `La demande d'ajout de ${row.collectivite} n'a pas pu être validée.`,
      });
    }
  }

  public async refuseDemande(row: DemandeAjoutOpRow): Promise<void> {
    const result = await this._store.refuseDemande(row.id);
    if (result === 'success') {
      this._notification.success({
        description: `La demande d'ajout de ${row.collectivite} a été refusée avec succès.`,
      });
      return;
    }
    if (result === 'error') {
      this._notification.error({
        description: `La demande d'ajout de ${row.collectivite} n'a pas pu être refusée.`,
      });
    }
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

  public async openFilterModal(): Promise<void> {
    await this._openFilterSortModal('filter');
  }

  public async openSortModal(): Promise<void> {
    await this._openFilterSortModal('sort');
  }

  private async _openFilterSortModal(initialTab: 'filter' | 'sort'): Promise<void> {
    const modalData: FilterSortModalData = {
      initialTab,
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
      this._applyFilterSort(result.filters, result.sorts);
    }
  }

  private _applyFilterSort(filters: FilterCondition[], sorts: SortCondition[]): void {
    this._store.setFilters(filters);
    this._store.setSorts(sorts);
  }
}
