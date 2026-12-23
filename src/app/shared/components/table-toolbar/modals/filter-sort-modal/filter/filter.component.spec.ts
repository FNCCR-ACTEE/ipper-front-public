import { signal, WritableSignal, inputBinding, outputBinding } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import {
  FilterCondition,
  FilterSortConfig,
  FilterCategoryType,
  TextFilterRelation,
  DateFilterRelation,
  LogicalOperator,
} from '@shared/types/filter-sort.types';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { FilterComponent } from './filter.component';

const mockConfig: FilterSortConfig = {
  columns: [
    { label: 'Sites', fieldKey: 'site', type: FilterCategoryType.TEXT },
    {
      label: 'Status',
      fieldKey: 'status',
      type: FilterCategoryType.STATUS,
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
    {
      label: 'Dernier accès',
      fieldKey: 'lastLoginAt',
      type: FilterCategoryType.DATE,
    },
  ],
};

const createMockConditions = (): FilterCondition[] => [
  {
    id: '1',
    category: 'Sites',
    relation: TextFilterRelation.CONTAINS,
    value: 'test1',
    logicalOperator: undefined,
  },
  {
    id: '2',
    category: 'Sites',
    relation: TextFilterRelation.EQUALS,
    value: 'test2',
    logicalOperator: LogicalOperator.AND,
  },
  {
    id: '3',
    category: 'Status',
    relation: TextFilterRelation.CONTAINS,
    value: 'test3',
    logicalOperator: LogicalOperator.OR,
  },
];

describe('FilterComponent', () => {
  let component: FilterComponent;
  let fixture: ComponentFixture<FilterComponent>;
  let conditionsSignal: WritableSignal<FilterCondition[]>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilterComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();
  });

  async function createComponent(conditions: FilterCondition[] = createMockConditions()) {
    conditionsSignal = signal<FilterCondition[]>([...conditions]);

    fixture = TestBed.createComponent(FilterComponent, {
      bindings: [
        inputBinding('config', () => mockConfig),
        inputBinding('conditions', () => conditionsSignal()),
        outputBinding('conditionsChange', (value: FilterCondition[]) =>
          conditionsSignal.set(value),
        ),
      ],
    });
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  function createDropEvent(
    previousIndex: number,
    currentIndex: number,
  ): CdkDragDrop<FilterCondition[]> {
    return {
      previousIndex,
      currentIndex,
      previousContainer: { data: [] },
      container: { data: [] },
      item: {},
      isPointerOverContainer: true,
      distance: { x: 0, y: 0 },
      dropPoint: { x: 0, y: 0 },
      event: new MouseEvent('drop'),
    } as unknown as CdkDragDrop<FilterCondition[]>;
  }

  describe('Component Creation', () => {
    it('should create', async () => {
      await createComponent();
      expect(component).toBeTruthy();
    });
  });

  describe('Date relations', () => {
    it('should hide value input for DATE IS_EMPTY', async () => {
      await createComponent();
      expect(component['isValueInputVisible'](DateFilterRelation.IS_EMPTY)).toBe(false);
    });

    it('should hide value input for DATE IS_NOT_EMPTY', async () => {
      await createComponent();
      expect(component['isValueInputVisible'](DateFilterRelation.IS_NOT_EMPTY)).toBe(
        false,
      );
    });

    it('should show value input for DATE EQUALS / BEFORE / AFTER', async () => {
      await createComponent();
      expect(component['isValueInputVisible'](DateFilterRelation.EQUALS)).toBe(true);
      expect(component['isValueInputVisible'](DateFilterRelation.BEFORE)).toBe(true);
      expect(component['isValueInputVisible'](DateFilterRelation.AFTER)).toBe(true);
    });

    it('should render a date input when category is a DATE column', async () => {
      const dateConditions: FilterCondition[] = [
        {
          id: '1',
          category: 'Dernier accès',
          relation: DateFilterRelation.EQUALS,
          value: '2025-05-15',
          logicalOperator: undefined,
        },
      ];
      await createComponent(dateConditions);

      const dateInput = fixture.nativeElement.querySelector(
        'actee-input input[type="date"]',
      );
      expect(dateInput).toBeTruthy();
    });
  });

  describe('Drag and Drop', () => {
    it('should reorder conditions when dropping from first to last position', async () => {
      await createComponent();

      const dropEvent = createDropEvent(0, 2);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      expect(conditions[0].id).toBe('2');
      expect(conditions[1].id).toBe('3');
      expect(conditions[2].id).toBe('1');
    });

    it('should reorder conditions when dropping from last to first position', async () => {
      await createComponent();

      const dropEvent = createDropEvent(2, 0);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      expect(conditions[0].id).toBe('3');
      expect(conditions[1].id).toBe('1');
      expect(conditions[2].id).toBe('2');
    });

    it('should ensure first item has no logical operator after reorder', async () => {
      await createComponent();

      const dropEvent = createDropEvent(0, 2);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      expect(conditions[0].logicalOperator).toBeUndefined();
      expect(conditions[1].logicalOperator).toBeDefined();
      expect(conditions[2].logicalOperator).toBeDefined();
    });

    it('should assign default AND operator to items without operator when moving to non-first position', async () => {
      const conditionsWithoutOperator: FilterCondition[] = [
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'test1',
          logicalOperator: undefined,
        },
        {
          id: '2',
          category: 'Sites',
          relation: TextFilterRelation.EQUALS,
          value: 'test2',
          logicalOperator: undefined,
        },
      ];

      await createComponent(conditionsWithoutOperator);

      // Move first item to last position
      const dropEvent = createDropEvent(0, 1);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      // First item should have no operator
      expect(conditions[0].logicalOperator).toBeUndefined();
      // Second item (originally first) should now have AND operator
      expect(conditions[1].logicalOperator).toBe(LogicalOperator.AND);
    });

    it('should preserve existing logical operator values when not the first item', async () => {
      await createComponent();

      // Move second item to third position (swap positions 1 and 2)
      const dropEvent = createDropEvent(1, 2);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      // First item should have no operator
      expect(conditions[0].logicalOperator).toBeUndefined();
      // Original third item (now second) should keep its OR operator
      expect(conditions[1].logicalOperator).toBe(LogicalOperator.OR);
      // Original second item (now third) should keep its AND operator
      expect(conditions[2].logicalOperator).toBe(LogicalOperator.AND);
    });

    it('should handle single condition without changing it', async () => {
      const singleCondition: FilterCondition[] = [
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'test1',
          logicalOperator: undefined,
        },
      ];

      await createComponent(singleCondition);

      const dropEvent = createDropEvent(0, 0);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      expect(conditions.length).toBe(1);
      expect(conditions[0].id).toBe('1');
      expect(conditions[0].logicalOperator).toBeUndefined();
    });
  });
});
