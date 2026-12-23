import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { CLES_API_LIST } from '../../cles-api-list';
import { CLES_API_SORTABLE_COLUMNS } from '../../cles-api.model';

@Component({
  selector: 'ipper-cles-api-internes-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    InputComponent,
    IconComponent,
    ButtonDirective,
    BadgeComponent,
    CheckboxComponent,
    PopoverDirective,
  ],
  templateUrl: './cles-api-internes-toolbar.component.html',
  styleUrl: './cles-api-internes-toolbar.component.less',
})
export class ClesApiInternesToolbarComponent {
  private readonly _facade = inject(CLES_API_LIST);

  readonly searchAriaLabel = input('Nom de la clé ou préfixe');
  readonly searchPlaceholder = input('Nom de la clé, préfixe');
  readonly sortableColumns = input<readonly string[]>(CLES_API_SORTABLE_COLUMNS);

  protected readonly searchQuery = this._facade.searchQuery;
  protected readonly activeOnly = this._facade.activeOnly;
  protected readonly filterCount = this._facade.filterCount;
  protected readonly sortValue = this._facade.sortValue;
  protected readonly sortCount = this._facade.sortCount;
  protected readonly resultsCount = this._facade.resultsCount;

  protected readonly positions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 4,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4,
    },
  ];

  protected onSearchQueryChange(query: string): void {
    this._facade.setSearchQuery(query);
  }

  protected clearSearchQuery(): void {
    this._facade.setSearchQuery('');
  }

  protected onActiveOnlyChange(activeOnly: boolean): void {
    this._facade.setActiveOnly(activeOnly);
  }

  protected sortBy(column: string): void {
    this._facade.toggleColumnSort(column);
  }

  protected clearSorting(): void {
    this._facade.clearSorting();
  }

  protected toggle(popover: PopoverDirective): void {
    if (popover.isOpen()) {
      popover.close();
    } else {
      popover.open('first');
    }
  }
}
