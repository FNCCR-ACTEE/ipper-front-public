import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { Component, inject } from '@angular/core';
import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';

@Component({
  selector: 'ipper-favorite-op-selection-footer',
  imports: [ButtonComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.less',
})
export class FavoriteOpSelectionFooterComponent {
  private _facade = inject(FavoriteOpSelectionFacade);

  public saveFavorites(): void {
    this._facade.saveFavorites();
  }
}
