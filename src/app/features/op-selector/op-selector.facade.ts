import { inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { SetPreferredOpUseCase } from '@domains/op/use-cases/setPreferredOp.usecase';
import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';
import { SidebarStore } from '@features/sidebar/sidebar.store';
import { OpSelectorStore } from './op-selector.store';

@Injectable()
export class OpSelectorFacade {
  private readonly _opSelectorStore = inject(OpSelectorStore);
  private readonly _sidebarStore = inject(SidebarStore);
  private readonly _favoriteOpSelectionFacade = inject(FavoriteOpSelectionFacade);
  private readonly _setPreferredOpUseCase = inject(SetPreferredOpUseCase);
  private readonly _navigation = inject(NavigationService);

  public readonly isOpened = this._opSelectorStore.isOpened;
  public readonly searchQuery = this._opSelectorStore.searchQuery;
  public readonly opList = this._opSelectorStore.opList;
  public readonly selectedOp = this._opSelectorStore.selectedOp;
  public readonly selectedOpId = this._opSelectorStore.selectedOpId;
  public readonly opFavoriteListLength = this._opSelectorStore.opFavoriteListLength;
  public readonly isNavigationMinimized = this._sidebarStore.minimized;

  public setSearchQuery(query: string): void {
    this._opSelectorStore.setSearchQuery(query);
  }

  public clearSearch(): void {
    this._opSelectorStore.clearSearch();
  }

  public close(): void {
    this._opSelectorStore.close();
  }

  public openFavoriteSelection(): void {
    this._favoriteOpSelectionFacade.toggleFavoriteOpSelection('left');
  }

  public selectOp(opId: string): void {
    this._setPreferredOpUseCase.execute(opId);
    this._opSelectorStore.close();
    this._navigation.goTo(IpperRoutes.DASHBOARD);
  }
}
