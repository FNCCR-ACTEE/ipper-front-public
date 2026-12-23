import { inject, Injectable } from '@angular/core';
import { SortDirection } from '@shared/types/filter-sort.types';
import { ConsentementsPdlTableStore } from './consentements-pdl-table.store';

@Injectable()
export class ConsentementsPdlTableFacade {
  private readonly _store = inject(ConsentementsPdlTableStore);

  public readonly filteredPdlList = this._store.filteredPdlList;
  public readonly pdlLength = this._store.pdlLength;
  public readonly pdlListResourceIsLoading = this._store.pdlListResourceIsLoading;
  public readonly sortValue = this._store.sortValue;
  public readonly sortTogglesActive = this._store.sortTogglesActive;

  public setSimpleSorting(simpleSortCondition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (simpleSortCondition.active === null) {
      this._store.deleteSorting();
    } else {
      this._store.setSorting({
        active: simpleSortCondition.active,
        direction: simpleSortCondition.direction as SortDirection,
      });
    }
  }
}
