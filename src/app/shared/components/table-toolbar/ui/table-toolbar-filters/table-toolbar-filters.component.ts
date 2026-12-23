import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { PopoverDirective } from '@shared/components/popover/popover.directive';
import { EditViewFiltersActionsEvent } from '@shared/components/table-toolbar/table-toolbar.types';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { EditViewFiltersActionsComponent } from '@shared/components/table-toolbar/ui/edit-view-filters-actions/edit-view-filters-actions.component';

@Component({
  selector: 'ipper-table-toolbar-filters',
  imports: [
    FormsModule,
    ButtonComponent,
    IconComponent,
    BadgeComponent,
    InputComponent,
    PopoverDirective,
    TooltipDirective,
  ],
  templateUrl: './table-toolbar-filters.component.html',
  styleUrl: './table-toolbar-filters.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableToolbarFiltersComponent {
  searchQuery = input.required<string>();
  filterCount = input(0);
  sortCount = input(0);
  canSaveViewFilters = input(false);
  canEditViewFilters = input(false);
  canRead = input(true);
  searchPlaceholder = input('Chercher...');

  searchQueryChange = output<string>();
  filterClick = output<void>();
  sortClick = output<void>();
  saveFiltersClick = output<void>();
  editFiltersActionsClick = output<EditViewFiltersActionsEvent>();
  clearSearchClick = output<void>();

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly editPopoverContent = EditViewFiltersActionsComponent;

  protected onSearchQueryChange(query: string): void {
    this.searchQueryChange.emit(query);
  }

  protected onClearSearch(): void {
    this.clearSearchClick.emit();
  }

  protected onFilterClick(): void {
    this.filterClick.emit();
  }

  protected onSortClick(): void {
    this.sortClick.emit();
  }

  protected onSaveFiltersClick(): void {
    this.saveFiltersClick.emit();
  }

  protected onEditViewFiltersActionsClick(event: unknown): void {
    if (event === 'save' || event === 'createAnotherOne') {
      this.editFiltersActionsClick.emit(event as EditViewFiltersActionsEvent);
    }
  }
}
