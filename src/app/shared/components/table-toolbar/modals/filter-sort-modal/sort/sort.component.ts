import {
  ChangeDetectionStrategy,
  Component,
  input,
  computed,
  model,
} from '@angular/core';

import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  SortCondition,
  FilterSortConfig,
  FilterCategoryType,
  SORT_DIRECTION_OPTIONS_TEXT,
  SORT_DIRECTION_OPTIONS_NUMBER,
  SORT_DIRECTION_OPTIONS_STATUS,
  SORT_DIRECTION_OPTIONS_SELECT,
  SORT_DIRECTION_OPTIONS_DATE,
  SortDirection,
} from '@shared/types/filter-sort.types';

@Component({
  selector: 'ipper-sort',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    ButtonComponent,
    IconComponent,
    SelectInputComponent,
  ],
  templateUrl: './sort.component.html',
  styleUrl: './sort.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortComponent {
  public config = input.required<FilterSortConfig>();
  public conditions = model.required<SortCondition[]>();

  protected categoryOptions = computed(() =>
    this.config().columns.map((col) => ({
      label: col.label,
      value: col.label,
    })),
  );

  protected getDirectionOptions(
    category: string,
  ): { label: string; value: SortDirection }[] {
    const column = this.config().columns.find((col) => col.label === category);
    if (!column) return SORT_DIRECTION_OPTIONS_TEXT;

    switch (column.type) {
      case FilterCategoryType.TEXT:
        return SORT_DIRECTION_OPTIONS_TEXT;
      case FilterCategoryType.NUMBER:
        return SORT_DIRECTION_OPTIONS_NUMBER;
      case FilterCategoryType.STATUS:
        return SORT_DIRECTION_OPTIONS_STATUS;
      case FilterCategoryType.SELECT:
        return SORT_DIRECTION_OPTIONS_SELECT;
      case FilterCategoryType.DATE:
        return SORT_DIRECTION_OPTIONS_DATE;
      default:
        return SORT_DIRECTION_OPTIONS_TEXT;
    }
  }

  protected removeCondition(id: string): void {
    this.conditions.update((conditions) => {
      const filtered = conditions.filter((c) => c.id !== id);
      if (filtered.length === 0) {
        return [this.createEmptyCondition()];
      }
      return filtered.map((condition, index) => ({
        ...condition,
        order: index,
      }));
    });
  }

  private createEmptyCondition(): SortCondition {
    return {
      id: crypto.randomUUID(),
      category: '',
      direction: SortDirection.ASC,
      order: 0,
    };
  }

  protected updateCategory(id: string, newCategory: string | number | null): void {
    if (newCategory === null) return;
    const categoryStr = String(newCategory);
    this.conditions.update((conditions) =>
      conditions.map((condition) =>
        condition.id === id ? { ...condition, category: categoryStr } : condition,
      ),
    );
  }

  protected updateDirection(id: string, newDirection: string | number | null): void {
    if (newDirection === null) return;
    const direction = newDirection as SortDirection;
    this.conditions.update((conditions) =>
      conditions.map((condition) =>
        condition.id === id ? { ...condition, direction: direction } : condition,
      ),
    );
  }

  protected drop(event: CdkDragDrop<SortCondition[]>): void {
    this.conditions.update((conditions) => {
      const updated = [...conditions];
      moveItemInArray(updated, event.previousIndex, event.currentIndex);

      // Recalculer la propriété order après réorganisation
      return updated.map((condition, index) => ({
        ...condition,
        order: index,
      }));
    });
  }
}
