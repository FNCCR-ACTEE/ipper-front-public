import { NotificationService } from '@shared/components/notification/notification.service';
import { inject, Injectable } from '@angular/core';
import { FavoriteOpSelectionStore } from '@features/favorite-op-selection/favorite-op-selection.store';
import { SidebarStore } from '@features/sidebar/sidebar.store';

@Injectable({
  providedIn: 'root',
})
export class FavoriteOpSelectionFacade {
  private _favoriteOpSelectionStore = inject(FavoriteOpSelectionStore);
  private readonly _sidebarStore = inject(SidebarStore);
  private _notification = inject(NotificationService);
  public readonly isNavigationMinimized = this._sidebarStore.minimized;
  public readonly searchQuery = this._favoriteOpSelectionStore.searchQuery;
  public readonly opList = this._favoriteOpSelectionStore.opList;
  public readonly favoriteList = this._favoriteOpSelectionStore.userFavorites;
  public readonly userFavoritesLength =
    this._favoriteOpSelectionStore.userFavoritesLength;
  public readonly parentOp = this._favoriteOpSelectionStore.parentOp;
  public readonly isAllFavoriteSelected =
    this._favoriteOpSelectionStore.isAllFavoriteSelected;
  public readonly isFavorite = this._favoriteOpSelectionStore.isFavorite;
  public readonly isOpened = this._favoriteOpSelectionStore.isOpened;
  public readonly position = this._favoriteOpSelectionStore.position;

  public setSearchQuery(query: string): void {
    this._favoriteOpSelectionStore.setSearchQuery(query);
  }

  public resetSearch(): void {
    this._favoriteOpSelectionStore.setSearchQuery('');
  }

  public toggleFavoriteOp(opId: string): void {
    const favoriteList = this.favoriteList();
    if (favoriteList.includes(opId)) {
      this._favoriteOpSelectionStore.removeFavorite(opId);
    } else {
      this._favoriteOpSelectionStore.addFavorite(opId);
    }
  }

  public selectAll(): void {
    this._favoriteOpSelectionStore.selectAll();
  }

  public deselectAll(): void {
    this._favoriteOpSelectionStore.resetFavorites();
  }

  public saveFavorites(): void {
    this._favoriteOpSelectionStore.saveFavoriteList();
    this.toggleFavoriteOpSelection();
    this._notification.success({ description: 'Périmètre configuré avec succès.' });
  }

  public toggleFavoriteOpSelection(position?: 'left' | 'right'): void {
    this._favoriteOpSelectionStore.toggleOpFavoriteSelection(position);
  }
}
