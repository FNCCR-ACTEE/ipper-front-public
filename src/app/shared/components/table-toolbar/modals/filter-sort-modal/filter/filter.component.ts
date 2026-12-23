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
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  ColumnConfig,
  FilterColumnOption,
  FilterCondition,
  FilterRelationOption,
  FilterSortConfig,
  FILTER_RELATION_OPTIONS,
  LOGICAL_OPERATOR_OPTIONS,
  LogicalOperator,
  FilterRelation,
  TextFilterRelation,
  StatusFilterRelation,
  NumberFilterRelation,
  SelectFilterRelation,
  DateFilterRelation,
} from '@shared/types/filter-sort.types';

@Component({
  selector: 'ipper-filter',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    ButtonComponent,
    ButtonLinkComponent,
    IconComponent,
    SelectInputComponent,
    InputComponent,
    BadgeComponent,
    IconEnergyComponent,
  ],
  templateUrl: './filter.component.html',
  styleUrl: './filter.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterComponent {
  public config = input.required<FilterSortConfig>();
  public conditions = model.required<FilterCondition[]>();

  protected get logicalOperatorOptions() {
    return LOGICAL_OPERATOR_OPTIONS;
  }

  protected categoryOptions = computed(() =>
    this.config().columns.map((col) => ({
      label: col.label,
      value: col.label,
    })),
  );

  protected columnByCategory = computed(() => {
    const map: Record<string, ColumnConfig> = {};
    for (const col of this.config().columns) {
      map[col.label] = col;
    }
    return map;
  });

  protected relationOptionsByCategory = computed(() => {
    const map: Record<string, FilterRelationOption[]> = {};
    for (const col of this.config().columns) {
      map[col.label] = FILTER_RELATION_OPTIONS[col.type];
    }
    return map;
  });

  protected getRelationOptions(category: string): FilterRelationOption[] {
    return this.relationOptionsByCategory()[category] ?? [];
  }

  protected isValueInputVisible(relation: FilterRelation): boolean {
    return (
      relation !== TextFilterRelation.IS_EMPTY &&
      relation !== TextFilterRelation.IS_NOT_EMPTY &&
      relation !== StatusFilterRelation.IS_EMPTY &&
      relation !== StatusFilterRelation.IS_NOT_EMPTY &&
      relation !== NumberFilterRelation.IS_EMPTY &&
      relation !== SelectFilterRelation.IS_EMPTY &&
      relation !== SelectFilterRelation.IS_NOT_EMPTY &&
      relation !== DateFilterRelation.IS_EMPTY &&
      relation !== DateFilterRelation.IS_NOT_EMPTY
    );
  }

  protected isMultiSelect(relation: FilterRelation): boolean {
    return (
      relation === StatusFilterRelation.IS_ONE_OF ||
      relation === StatusFilterRelation.IS_NONE_OF
    );
  }

  protected isCheckboxDropoverColumn(category: string): boolean {
    return this.columnByCategory()[category]?.multiSelectInput === 'checkboxDropover';
  }

  protected getCheckboxDropoverOptions(category: string): FilterColumnOption[] {
    return this.columnByCategory()[category]?.options ?? [];
  }

  protected getValueArray(condition: FilterCondition): (string | number)[] {
    if (Array.isArray(condition.value)) return condition.value;
    if (condition.value != null) return [condition.value as string | number];
    return [];
  }

  protected getValueStringArray(condition: FilterCondition): string[] {
    return this.getValueArray(condition).map(String);
  }

  protected removeCondition(id: string): void {
    this.conditions.update((conditions) => {
      const filtered = conditions.filter((c) => c.id !== id);
      if (filtered.length === 0) {
        return [this.createEmptyCondition()];
      }
      filtered[0].logicalOperator = undefined;
      return filtered;
    });
  }

  private createEmptyCondition(): FilterCondition {
    return {
      id: crypto.randomUUID(),
      category: '',
      relation: TextFilterRelation.EQUALS,
      value: null,
      logicalOperator: undefined,
    };
  }

  protected updateCategory(id: string, newCategory: string | number | null): void {
    if (newCategory === null) return;
    const categoryStr = String(newCategory);
    this.conditions.update((conditions) =>
      conditions.map((condition) => {
        if (condition.id === id) {
          const column = this.config().columns.find((col) => col.label === categoryStr);
          const defaultRelation =
            column?.defaultRelation ??
            (column
              ? FILTER_RELATION_OPTIONS[column.type][0].value
              : TextFilterRelation.EQUALS);

          return {
            ...condition,
            category: categoryStr,
            relation: defaultRelation,
            value: null,
          };
        }
        return condition;
      }),
    );
  }

  protected updateRelation(id: string, newRelation: string | number | null): void {
    if (newRelation === null) return;
    this.conditions.update((conditions) =>
      conditions.map((condition) => {
        if (condition.id === id) {
          const relation = newRelation as FilterRelation;
          const shouldResetValue =
            !this.isValueInputVisible(relation) ||
            !this.isValueInputVisible(condition.relation);

          return {
            ...condition,
            relation: relation,
            value: shouldResetValue ? null : condition.value,
          };
        }
        return condition;
      }),
    );
  }

  protected updateValue(
    id: string,
    newValue: string | number | string[] | number[] | null,
  ): void {
    this.conditions.update((conditions) =>
      conditions.map((condition) =>
        condition.id === id ? { ...condition, value: newValue } : condition,
      ),
    );
  }

  protected updateLogicalOperator(
    id: string,
    operator: string | number | null | undefined,
  ): void {
    if (operator === null || operator === undefined) return;

    this.conditions.update((conditions) =>
      conditions.map((condition) =>
        condition.id === id
          ? { ...condition, logicalOperator: operator as LogicalOperator }
          : condition,
      ),
    );
  }

  protected handleMultiSelectChange(
    id: string,
    selectedValue: string | number | null,
  ): void {
    const condition = this.conditions().find((c) => c.id === id);
    if (!condition) return;

    const currentValues = this.getValueArray(condition);

    if (selectedValue === null || selectedValue === undefined) {
      this.updateValue(id, []);
      return;
    }

    const valueIndex = currentValues.indexOf(selectedValue);
    const newValues =
      valueIndex >= 0
        ? currentValues.filter((v: string | number) => v !== selectedValue)
        : [...currentValues, selectedValue];
    this.updateValue(id, newValues as string[] | number[]);
  }

  protected drop(event: CdkDragDrop<FilterCondition[]>): void {
    this.conditions.update((conditions) => {
      const updated = [...conditions];
      const movedItem = updated[event.previousIndex];
      const movedOperator = movedItem.logicalOperator;

      moveItemInArray(updated, event.previousIndex, event.currentIndex);

      // Gérer les opérateurs selon la nouvelle position
      if (event.currentIndex === 0 && event.previousIndex !== 0) {
        // L'élément déplacé arrive en position 0: perd son opérateur
        // L'ancien élément en position 0 (maintenant en 1) prend l'opérateur de l'élément déplacé
        updated[1].logicalOperator = movedOperator ?? LogicalOperator.AND;
      } else if (event.previousIndex === 0 && event.currentIndex !== 0) {
        // Le premier élément est déplacé ailleurs
        // L'élément déplacé prend l'opérateur de l'ancien index 1 (nouveau index 0)
        const newFirstOperator = updated[0].logicalOperator;
        updated[event.currentIndex].logicalOperator =
          newFirstOperator ?? LogicalOperator.AND;
      }

      // S'assurer que le premier élément n'a pas d'opérateur et tous les autres en ont un
      return updated.map((condition, index) => ({
        ...condition,
        logicalOperator:
          index === 0 ? undefined : (condition.logicalOperator ?? LogicalOperator.AND),
      }));
    });
  }
}
