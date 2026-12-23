import { inject, Injectable } from '@angular/core';
import { SortDirection } from '@shared/types/filter-sort.types';
import { Router } from '@angular/router';
import { AdminUtilisateursStore } from './admin-utilisateurs.store';

@Injectable()
export class AdminUtilisateursFacade {
  private readonly _store = inject(AdminUtilisateursStore);
  private readonly _router = inject(Router);
  public readonly usersDataTable = this._store.usersDataTable;
  public readonly usersLength = this._store.usersLength;
  public readonly isLoading = this._store.isLoading;
  public readonly sortValue = this._store.sortValue;
  public readonly sortTogglesActive = this._store.sortTogglesActive;
  public readonly searchQuery = this._store.searchQuery;
  public readonly pendingOnly = this._store.pendingOnly;
  public readonly canExport = this._store.canExport;
  public readonly exportLoading = this._store.exportLoading;

  public setSimpleSorting(condition: {
    active: string | null;
    direction: 'asc' | 'desc';
  }): void {
    if (condition.active === null) {
      this._store.deleteSorting();
    } else {
      this._store.setSorting({
        active: condition.active,
        direction: condition.direction as SortDirection,
      });
    }
  }

  public editUser(userId: string): void {
    this._router.navigate(['/admin/utilisateurs', userId]);
  }

  public setSearchQuery(query: string): void {
    this._store.setSearchQuery(query);
  }

  public setPendingOnly(pendingOnly: boolean): void {
    this._store.setPendingOnly(pendingOnly);
  }

  public downloadExport(): void {
    this._store.launchExport();
  }
}
