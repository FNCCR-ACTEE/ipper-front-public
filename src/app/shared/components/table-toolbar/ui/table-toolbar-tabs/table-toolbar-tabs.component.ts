import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ViewFilters } from '@domains/view-filters/view-filters.model';
import { ViewFiltersActionsComponent } from '@shared/components/table-toolbar/ui/view-filters-actions/view-filters-actions.component';
import { PopoverDirective } from '@shared/components/popover/popover.directive';
import {
  TableToolbarSelectedView,
  ViewFiltersActionsEvent,
} from '@shared/components/table-toolbar/table-toolbar.types';

@Component({
  selector: 'ipper-table-toolbar-tabs',
  imports: [IconComponent, PopoverDirective],
  templateUrl: './table-toolbar-tabs.component.html',
  styleUrl: './table-toolbar-tabs.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableToolbarTabsComponent {
  viewFilters = input.required<ViewFilters[]>();
  selectedViewId = model<TableToolbarSelectedView>('all');

  viewFiltersActionsClick = output<{
    event: ViewFiltersActionsEvent;
    view: ViewFilters;
  }>();

  protected readonly popoverContent = ViewFiltersActionsComponent;

  protected onSelectView(viewId: TableToolbarSelectedView, event?: Event): void {
    if (event && this.isViewFiltersActionClick(event)) {
      return;
    }

    this.selectedViewId.set(viewId);
  }

  private isViewFiltersActionClick(event: Event): boolean {
    return (
      event.target instanceof Element &&
      event.target.closest('.view-filters-actions') !== null
    );
  }

  protected onViewFiltersActionsClick(event: unknown, view: ViewFilters): void {
    if (event !== 'editName' && event !== 'duplicate' && event !== 'delete') {
      return;
    }

    this.viewFiltersActionsClick.emit({
      event,
      view,
    });
  }
}
