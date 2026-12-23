import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  FilterCondition,
  FilterRelation,
  FilterSortModalData,
  FilterSortModalResult,
  LogicalOperator,
  NumberFilterRelation,
  SelectFilterRelation,
  DateFilterRelation,
  SortCondition,
  SortDirection,
  StatusFilterRelation,
  TextFilterRelation,
} from '@shared/types/filter-sort.types';
import isEqual from 'lodash/isEqual';
import { FilterComponent } from './filter/filter.component';
import { SortComponent } from './sort/sort.component';

@Component({
  selector: 'ipper-filter-sort-modal',
  imports: [
    FormsModule,
    ButtonComponent,
    IconComponent,
    BadgeComponent,
    FilterComponent,
    SortComponent,
    TabsBarComponent,
    TabComponent,
  ],
  templateUrl: './filter-sort-modal.component.html',
  styleUrl: './filter-sort-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.enter)': 'onEnter($event)',
  },
})
export class FilterSortModalComponent {
  private readonly modalService = inject(ModalService);

  protected readonly modalData = computed(() => {
    return this.modalService.data() as FilterSortModalData | undefined;
  });

  protected readonly activeTab = linkedSignal<'filter' | 'sort'>(
    () => this.modalData()?.initialTab || 'filter',
  );

  protected readonly filterConditions = linkedSignal<FilterCondition[]>(() => {
    const data = this.modalData();
    return data && data.currentFilters?.length
      ? [...data.currentFilters]
      : [this.createEmptyFilterCondition()];
  });

  protected readonly sortConditions = linkedSignal<SortCondition[]>(() => {
    const data = this.modalData();
    return data && data.currentSorts?.length
      ? [...data.currentSorts]
      : [this.createEmptySortCondition()];
  });

  private readonly initialFilterConditions = computed<FilterCondition[]>(() => {
    const data = this.modalData();
    return data ? [...data.currentFilters] : [];
  });

  private readonly initialSortConditions = computed<SortCondition[]>(() => {
    const data = this.modalData();
    return data ? [...data.currentSorts] : [];
  });

  protected readonly filterCount = computed(
    () =>
      this.filterConditions().filter((condition, index) =>
        this.isFilterConditionValid(condition, index),
      ).length,
  );

  protected readonly sortCount = computed(
    () => this.sortConditions().filter((condition) => condition.category).length,
  );
  protected readonly canApply = computed(() => {
    const allFilters = this.filterConditions();
    const filledFilters = allFilters.filter((c) => c.category);
    const filledSorts = this.sortConditions().filter((c) => c.category);

    const hasInvalidFilters = filledFilters.some(
      (condition) =>
        !this.isFilterConditionValid(condition, allFilters.indexOf(condition)),
    );

    if (hasInvalidFilters) {
      return false;
    }

    return (
      this.haveConditionsChanged(filledFilters, this.initialFilterConditions()) ||
      this.haveConditionsChanged(filledSorts, this.initialSortConditions())
    );
  });

  selectTab(tab: 'filter' | 'sort'): void {
    this.activeTab.set(tab);
  }

  isTabActive(tab: 'filter' | 'sort'): boolean {
    return this.activeTab() === tab;
  }

  protected clearAll(): void {
    if (this.activeTab() === 'filter') {
      this.filterConditions.set([this.createEmptyFilterCondition()]);
    } else {
      this.sortConditions.set([this.createEmptySortCondition()]);
    }
  }

  protected onAddCondition(): void {
    this.filterConditions.update((conditions) => {
      const newCondition: FilterCondition = {
        ...this.createEmptyFilterCondition(),
        logicalOperator: conditions.length > 0 ? LogicalOperator.AND : undefined,
      };
      return [...conditions, newCondition];
    });
  }

  private createEmptyFilterCondition(): FilterCondition {
    return {
      id: crypto.randomUUID(),
      category: '',
      relation: TextFilterRelation.EQUALS,
      value: null,
      logicalOperator: undefined,
    };
  }

  protected onAddSortCondition(): void {
    const data = this.modalData();
    if (!data) return;

    const newCondition: SortCondition = {
      ...this.createEmptySortCondition(),
      order: this.sortConditions().length,
    };
    this.sortConditions.update((conditions) => [...conditions, newCondition]);
  }

  private createEmptySortCondition(): SortCondition {
    return {
      id: crypto.randomUUID(),
      category: '',
      direction: SortDirection.ASC,
      order: 0,
    };
  }

  protected onEnter(event: Event): void {
    if (this.canApply()) {
      event.preventDefault();
      this.apply();
    }
  }

  protected apply(): void {
    const result: FilterSortModalResult = {
      filters: this.filterConditions().filter((c) => c.category),
      sorts: this.sortConditions().filter((c) => c.category),
    };

    this.modalService.close({ type: 'close', value: result });
  }

  private haveConditionsChanged<T>(current: T[], initial: T[]): boolean {
    return !isEqual(current, initial);
  }

  private isFilterConditionValid(condition: FilterCondition, index: number): boolean {
    if (!condition.category || !condition.relation) {
      return false;
    }

    if (index !== 0 && !condition.logicalOperator) {
      return false;
    }

    if (
      this.shouldShowValueInput(condition.relation) &&
      this.isValueEmpty(condition.value)
    ) {
      return false;
    }

    return true;
  }

  private shouldShowValueInput(relation: FilterRelation): boolean {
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

  private isValueEmpty(value: string | number | string[] | number[] | null): boolean {
    if (value === null || value === undefined) return true;
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === 'string') return value.trim() === '';
    return false;
  }
}
