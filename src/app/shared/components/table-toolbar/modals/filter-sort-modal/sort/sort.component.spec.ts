import { signal, WritableSignal, inputBinding, outputBinding } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import {
  SortCondition,
  FilterSortConfig,
  FilterCategoryType,
  SortDirection,
  SORT_DIRECTION_OPTIONS_TEXT,
  SORT_DIRECTION_OPTIONS_NUMBER,
  SORT_DIRECTION_OPTIONS_STATUS,
  SORT_DIRECTION_OPTIONS_SELECT,
  SORT_DIRECTION_OPTIONS_DATE,
} from '@shared/types/filter-sort.types';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { SortComponent } from './sort.component';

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
    { label: 'Surface', fieldKey: 'surface', type: FilterCategoryType.NUMBER },
    {
      label: 'Usage',
      fieldKey: 'usage',
      type: FilterCategoryType.SELECT,
      options: [
        { label: 'Mairie', value: 'MAIRIE' },
        { label: 'École', value: 'ECOLE' },
      ],
    },
    {
      label: 'Dernier accès',
      fieldKey: 'lastLoginAt',
      type: FilterCategoryType.DATE,
    },
  ],
};

const createMockConditions = (): SortCondition[] => [
  { id: '1', category: 'Sites', direction: SortDirection.ASC, order: 0 },
  { id: '2', category: 'Status', direction: SortDirection.DESC, order: 1 },
  { id: '3', category: 'Surface', direction: SortDirection.ASC, order: 2 },
];

describe('SortComponent', () => {
  let component: SortComponent;
  let fixture: ComponentFixture<SortComponent>;
  let conditionsSignal: WritableSignal<SortCondition[]>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SortComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();
  });

  async function createComponent(conditions: SortCondition[] = createMockConditions()) {
    conditionsSignal = signal<SortCondition[]>([...conditions]);

    fixture = TestBed.createComponent(SortComponent, {
      bindings: [
        inputBinding('config', () => mockConfig),
        inputBinding('conditions', () => conditionsSignal()),
        outputBinding('conditionsChange', (value: SortCondition[]) =>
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
  ): CdkDragDrop<SortCondition[]> {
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
    } as unknown as CdkDragDrop<SortCondition[]>;
  }

  describe('Component Creation', () => {
    it('should create', async () => {
      await createComponent();
      expect(component).toBeTruthy();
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

    it('should recalculate order property after reorder', async () => {
      await createComponent();

      const dropEvent = createDropEvent(2, 0);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      expect(conditions[0].order).toBe(0);
      expect(conditions[1].order).toBe(1);
      expect(conditions[2].order).toBe(2);
    });

    it('should update order correctly for all items after moving first to middle', async () => {
      await createComponent();

      const dropEvent = createDropEvent(0, 1);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      // After moving item from index 0 to 1: order should be [2, 1, 3]
      expect(conditions[0].id).toBe('2');
      expect(conditions[0].order).toBe(0);
      expect(conditions[1].id).toBe('1');
      expect(conditions[1].order).toBe(1);
      expect(conditions[2].id).toBe('3');
      expect(conditions[2].order).toBe(2);
    });

    it('should handle single condition without changing order', async () => {
      const singleCondition: SortCondition[] = [
        { id: '1', category: 'Sites', direction: SortDirection.ASC, order: 0 },
      ];

      await createComponent(singleCondition);

      const dropEvent = createDropEvent(0, 0);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      expect(conditions.length).toBe(1);
      expect(conditions[0].id).toBe('1');
      expect(conditions[0].order).toBe(0);
    });

    it('should preserve other properties when reordering', async () => {
      await createComponent();

      const dropEvent = createDropEvent(0, 2);
      component['drop'](dropEvent);
      await fixture.whenStable();

      const conditions = component.conditions();
      // Original first item (now last) should keep its properties
      const movedCondition = conditions.find((c) => c.id === '1');
      expect(movedCondition?.category).toBe('Sites');
      expect(movedCondition?.direction).toBe(SortDirection.ASC);
    });
  });

  describe('getDirectionOptions', () => {
    it('should return TEXT direction options for TEXT column', async () => {
      await createComponent();
      const options = component['getDirectionOptions']('Sites');
      expect(options).toBe(SORT_DIRECTION_OPTIONS_TEXT);
    });

    it('should return NUMBER direction options for NUMBER column', async () => {
      await createComponent();
      const options = component['getDirectionOptions']('Surface');
      expect(options).toBe(SORT_DIRECTION_OPTIONS_NUMBER);
    });

    it('should return STATUS direction options for STATUS column', async () => {
      await createComponent();
      const options = component['getDirectionOptions']('Status');
      expect(options).toBe(SORT_DIRECTION_OPTIONS_STATUS);
    });

    it('should return SELECT direction options for SELECT column', async () => {
      await createComponent();
      const options = component['getDirectionOptions']('Usage');
      expect(options).toBe(SORT_DIRECTION_OPTIONS_SELECT);
    });

    it('should return DATE direction options for DATE column', async () => {
      await createComponent();
      const options = component['getDirectionOptions']('Dernier accès');
      expect(options).toBe(SORT_DIRECTION_OPTIONS_DATE);
    });

    it('should return TEXT direction options for unknown column', async () => {
      await createComponent();
      const options = component['getDirectionOptions']('Unknown');
      expect(options).toBe(SORT_DIRECTION_OPTIONS_TEXT);
    });
  });
});
