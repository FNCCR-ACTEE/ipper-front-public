import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';
import { Component, inject } from '@angular/core';
import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';

@Component({
  selector: 'ipper-favorite-op-selection-list',
  imports: [ButtonComponent, DropoverItemComponent],
  templateUrl: './list.component.html',
  styleUrl: './list.component.less',
})
export class FavoriteOpSelectionListComponent {
  private _facade = inject(FavoriteOpSelectionFacade);
  protected readonly opList = this._facade.opList;
  protected readonly favoriteList = this._facade.favoriteList;
  protected readonly parentOp = this._facade.parentOp;
  protected readonly allSelected = this._facade.isAllFavoriteSelected;
  protected readonly userFavoritesLength = this._facade.userFavoritesLength;

  public toggleFavoriteOp(opId: string): void {
    this._facade.toggleFavoriteOp(opId);
  }

  public isFavorite(opId: string): boolean {
    return this._facade.isFavorite(opId);
  }

  public selectAll(): void {
    this._facade.selectAll();
  }

  public deselectAll(): void {
    this._facade.deselectAll();
  }
}
