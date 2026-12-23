import { inject, Injectable } from '@angular/core';
import { SortDirection } from '@shared/types/filter-sort.types';
import { ClesApiListController } from './cles-api-list';
import { ClesApiCollectivitesStore } from './cles-api-collectivites.store';

@Injectable()
export class ClesApiCollectivitesFacade implements ClesApiListController {
  private readonly _store = inject(ClesApiCollectivitesStore);

  public readonly isLoading = this._store.isLoading;
  public readonly error = this._store.error;
  public readonly hasKeys = this._store.hasKeys;
  public readonly rows = this._store.rows;
  public readonly dataTable = this._store.dataTable;
  public readonly resultsCount = this._store.resultsCount;
  public readonly searchQuery = this._store.searchQuery;
  public readonly activeOnly = this._store.activeOnly;
  public readonly filterCount = this._store.filterCount;
  public readonly sortValue = this._store.sortValue;
  public readonly sortCount = this._store.sortCount;
  public readonly sortTogglesActive = this._store.sortTogglesActive;

  public setSearchQuery(query: string): void {
    this._store.setSearchQuery(query);
  }

  public setActiveOnly(activeOnly: boolean): void {
    this._store.setActiveOnly(activeOnly);
  }

  public setSimpleSorting(condition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (condition.active === null) {
      this._store.clearSorting();
      return;
    }
    this._store.setSimpleSorting({
      active: condition.active,
      direction: condition.direction as SortDirection,
    });
  }

  public toggleColumnSort(column: string): void {
    const current = this.sortValue();
    if (current.active !== column) {
      this.setSimpleSorting({ active: column, direction: 'asc' });
      return;
    }
    this.setSimpleSorting({
      active: column,
      direction: current.direction === 'asc' ? 'desc' : 'asc',
    });
  }

  public clearSorting(): void {
    this._store.clearSorting();
  }
}
