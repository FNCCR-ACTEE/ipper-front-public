import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';
import { defaultPage } from '@core/navigation/default-page';
import { OrganismesPublicsStore } from './organismes-publics.store';

@Injectable()
export class OrganismesPublicsFacade {
  private readonly _store = inject(OrganismesPublicsStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _logoutUseCase = inject(LogoutUseCase);
  private readonly _setPreferredOpUseCase = inject(SetPreferredOpUseCase);
  private readonly _router = inject(Router);

  public readonly searchQuery = this._store.searchQuery;
  public readonly opList = this._store.opList;
  public readonly connectedUserEmail = this._authStore.connectedUserEmail;

  public setSearchQuery(query: string): void {
    this._store.setSearchQuery(query);
  }

  public clearSearch(): void {
    this._store.clearSearch();
  }

  public selectOp(opId: string): void {
    this._setPreferredOpUseCase.execute(opId);
    this._router.navigate(['app', opId, defaultPage]);
  }

  public logout(): void {
    this._logoutUseCase.execute();
  }
}
