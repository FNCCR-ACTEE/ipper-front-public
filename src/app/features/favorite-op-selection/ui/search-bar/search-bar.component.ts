import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';

@Component({
  selector: 'ipper-favorite-op-selection-search-bar',
  imports: [InputComponent, IconComponent, FormsModule],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.less',
})
export class FavoriteOpSelectionSearchBarComponent {
  private _facade = inject(FavoriteOpSelectionFacade);
  protected readonly searchQuery = this._facade.searchQuery;

  public setSearchQuery(query: string): void {
    this._facade.setSearchQuery(query);
  }

  public clearSearch(): void {
    this._facade.resetSearch();
  }
}
