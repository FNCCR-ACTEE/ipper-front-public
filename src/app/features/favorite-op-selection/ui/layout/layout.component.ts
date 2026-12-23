import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FavoriteOpSelectionFacade } from '@features/favorite-op-selection/favorite-op-selection.facade';
import { FavoriteOpSelectionFooterComponent } from '@features/favorite-op-selection/ui/footer/footer.component';
import { FavoriteOpSelectionListComponent } from '@features/favorite-op-selection/ui/list/list.component';
import { FavoriteOpSelectionSearchBarComponent } from '@features/favorite-op-selection/ui/search-bar/search-bar.component';

@Component({
  selector: 'ipper-favorite-op-selection',
  imports: [
    FavoriteOpSelectionSearchBarComponent,
    FavoriteOpSelectionListComponent,
    FavoriteOpSelectionFooterComponent,
    ButtonComponent,
    IconComponent,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'position()',
    '[class.opened]': 'isOpened()',
    '[class.minimized]': 'navMinimized()',
  },
})
export class FavoriteOpSelectionComponent {
  private _facade = inject(FavoriteOpSelectionFacade);
  protected readonly position = this._facade.position;
  protected readonly isOpened = this._facade.isOpened;
  protected readonly navMinimized = this._facade.isNavigationMinimized;

  close(): void {
    this._facade.toggleFavoriteOpSelection();
  }
}
