import type { MockedObject } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import {
  FilterCategoryType,
  FilterCondition,
  FilterSortModalData,
  LogicalOperator,
  SortCondition,
  SortDirection,
  StatusFilterRelation,
  TextFilterRelation,
} from '@shared/types/filter-sort.types';
import { ModalService } from '@shared/components/modal/modal.service';
import { FilterSortModalComponent } from './filter-sort-modal.component';

describe('FilterSortModalComponent', () => {
  let component: FilterSortModalComponent;
  let fixture: ComponentFixture<FilterSortModalComponent>;
  let modalService: MockedObject<ModalService>;
  let dataSignal: WritableSignal<FilterSortModalData | undefined>;

  const mockConfig = {
    columns: [
      {
        label: 'Sites',
        fieldKey: 'site',
        type: FilterCategoryType.TEXT,
      },
      {
        label: 'Status',
        fieldKey: 'status',
        type: FilterCategoryType.STATUS,
        options: [
          { label: 'Active', value: 'active' },
          { label: 'Inactive', value: 'inactive' },
        ],
      },
    ],
  };

  const mockFilterCondition: FilterCondition = {
    id: '1',
    category: 'Sites',
    relation: TextFilterRelation.CONTAINS,
    value: 'test',
    logicalOperator: LogicalOperator.AND,
  };

  const mockSortCondition: SortCondition = {
    id: '1',
    category: 'Sites',
    direction: SortDirection.ASC,
    order: 0,
  };

  beforeEach(async () => {
    dataSignal = signal<FilterSortModalData | undefined>(undefined);
    const modalServiceSpy = {
      close: vi.fn().mockName('ModalService.close'),
      data: dataSignal,
    };

    await TestBed.configureTestingModule({
      imports: [FilterSortModalComponent],
      providers: [
        { provide: ModalService, useValue: modalServiceSpy },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    }).compileComponents();

    modalService = TestBed.inject(ModalService) as MockedObject<ModalService>;
  });

  async function createComponent(modalData?: FilterSortModalData) {
    if (modalData) {
      dataSignal.set(modalData);
    }
    fixture = TestBed.createComponent(FilterSortModalComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  }

  describe('Component Creation', () => {
    it('should create', async () => {
      await createComponent();
      expect(component).toBeTruthy();
    });

    it('should initialize with filter tab active by default', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      expect(component.isTabActive('filter')).toBe(true);
    });

    it('should initialize with sort tab active when specified', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      expect(component.isTabActive('sort')).toBe(true);
    });
  });

  describe('Tab Management', () => {
    beforeEach(async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);
    });

    it('should switch to filter tab', () => {
      component.selectTab('filter');
      expect(component.isTabActive('filter')).toBe(true);
      expect(component.isTabActive('sort')).toBe(false);
    });

    it('should switch to sort tab', () => {
      component.selectTab('sort');
      expect(component.isTabActive('sort')).toBe(true);
      expect(component.isTabActive('filter')).toBe(false);
    });
  });

  describe('Filter and Sort Conditions', () => {
    it('should initialize with existing filters', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [mockFilterCondition],
        currentSorts: [],
      };
      await createComponent(modalData);

      expect(component['filterConditions']()).toEqual([mockFilterCondition]);
    });

    it('should initialize with existing sorts', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [mockSortCondition],
      };
      await createComponent(modalData);

      expect(component['sortConditions']()).toEqual([mockSortCondition]);
    });

    it('should initialize with one empty condition when no filters provided', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      const conditions = component['filterConditions']();
      expect(conditions.length).toBe(1);
      expect(conditions[0].category).toBe('');
    });

    it('should initialize with one empty condition when no sorts provided', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      const conditions = component['sortConditions']();
      expect(conditions.length).toBe(1);
      expect(conditions[0].category).toBe('');
    });

    it('should count filter conditions correctly', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [mockFilterCondition, { ...mockFilterCondition, id: '2' }],
        currentSorts: [],
      };
      await createComponent(modalData);

      expect(component['filterCount']()).toBe(2);
    });

    it('should count sort conditions correctly', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [mockSortCondition, { ...mockSortCondition, id: '2' }],
      };
      await createComponent(modalData);

      expect(component['sortCount']()).toBe(2);
    });
  });

  describe('Adding Conditions', () => {
    it('should add a filter condition with empty values', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Already initialized with one empty condition
      const conditions = component['filterConditions']();
      expect(conditions.length).toBe(1);
      expect(conditions[0].category).toBe('');
      expect(conditions[0].relation).toBe(TextFilterRelation.EQUALS);
      expect(conditions[0].value).toBeNull();
      expect(conditions[0].logicalOperator).toBeUndefined();
    });

    it('should add a sort condition with empty values', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Already initialized with one empty condition
      const conditions = component['sortConditions']();
      expect(conditions.length).toBe(1);
      expect(conditions[0].category).toBe('');
      expect(conditions[0].direction).toBe(SortDirection.ASC);
      expect(conditions[0].order).toBe(0);
    });

    it('should add a new filter condition with logical operator on the new condition', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Already has one empty condition, add another
      component['onAddCondition']();

      const conditions = component['filterConditions']();
      expect(conditions.length).toBe(2);
      expect(conditions[0].logicalOperator).toBeUndefined();
      expect(conditions[1].logicalOperator).toBe(LogicalOperator.AND);
    });

    it('should not add logical operator to first filter condition', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      const conditions = component['filterConditions']();
      expect(conditions[0].logicalOperator).toBeUndefined();
    });

    it('should add a new sort condition with incremented order', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Already has one empty condition, add another
      component['onAddSortCondition']();

      const conditions = component['sortConditions']();
      expect(conditions.length).toBe(2);
      expect(conditions[0].order).toBe(0);
      expect(conditions[1].category).toBe('');
      expect(conditions[1].direction).toBe(SortDirection.ASC);
      expect(conditions[1].order).toBe(1);
    });
  });

  describe('Clear All', () => {
    it('should clear only filters when filter tab is active', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [mockFilterCondition],
        currentSorts: [mockSortCondition],
      };
      await createComponent(modalData);

      component['clearAll']();

      const filterConditions = component['filterConditions']();
      expect(filterConditions.length).toBe(1);
      expect(filterConditions[0].category).toBe('');
      expect(component['sortConditions']()).toEqual([mockSortCondition]);
    });

    it('should clear only sorts when sort tab is active', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'sort',
        config: mockConfig,
        currentFilters: [mockFilterCondition],
        currentSorts: [mockSortCondition],
      };
      await createComponent(modalData);

      component['clearAll']();

      expect(component['filterConditions']()).toEqual([mockFilterCondition]);
      const sortConditions = component['sortConditions']();
      expect(sortConditions.length).toBe(1);
      expect(sortConditions[0].category).toBe('');
    });
  });

  describe('Apply Logic', () => {
    it('should be disabled when no changes have been made', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // No changes made, canApply should be false
      expect(component['canApply']()).toBe(false);
    });

    it('should be disabled when filter has empty category', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Add an empty condition
      component['onAddCondition']();

      // Empty condition has empty category, so canApply should be false
      expect(component['canApply']()).toBe(false);
    });

    it('should be enabled when filter condition is filled with valid data', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Add a valid filter condition
      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'test',
          logicalOperator: undefined,
        },
      ]);

      expect(component['canApply']()).toBe(true);
    });

    it('should be disabled when filters are invalid (missing category)', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Add a condition with empty category
      component['onAddCondition']();

      expect(component['canApply']()).toBe(false);
    });

    it('should be enabled when clearing existing filters', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [mockFilterCondition],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Verify button is disabled before changes (no changes yet)
      expect(component['canApply']()).toBe(false);

      // Clear all filters
      component['clearAll']();
      await fixture.whenStable();

      // After clearing, conditions changed from initial state
      expect(component['canApply']()).toBe(true);
    });

    it('should close modal with results when applying', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      // Add a valid filter condition
      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'test',
          logicalOperator: undefined,
        },
      ]);

      component['apply']();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: {
          filters: expect.any(Array),
          sorts: [],
        },
      });
    });
  });

  describe('Value Validation', () => {
    it('should be disabled when filter requires value but value is null', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: null,
          logicalOperator: undefined,
        },
      ]);

      expect(component['canApply']()).toBe(false);
    });

    it('should be disabled when filter requires value but value is empty string', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: '   ',
          logicalOperator: undefined,
        },
      ]);

      expect(component['canApply']()).toBe(false);
    });

    it('should be enabled when filter uses IS_EMPTY relation without value', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.IS_EMPTY,
          value: null,
          logicalOperator: undefined,
        },
      ]);

      expect(component['canApply']()).toBe(true);
    });

    it('should be enabled when filter uses IS_NOT_EMPTY relation without value', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.IS_NOT_EMPTY,
          value: null,
          logicalOperator: undefined,
        },
      ]);

      expect(component['canApply']()).toBe(true);
    });

    it('should be disabled when filter requires multi-select value but array is empty', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      component['filterConditions'].set([
        {
          id: '1',
          category: 'Status',
          relation: StatusFilterRelation.IS_ONE_OF,
          value: [],
          logicalOperator: undefined,
        },
      ]);

      expect(component['canApply']()).toBe(false);
    });

    it('should not count filters with missing required value in filterCount', async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);

      component['filterConditions'].set([
        {
          id: '1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: null,
          logicalOperator: undefined,
        },
        {
          id: '2',
          category: 'Sites',
          relation: TextFilterRelation.IS_EMPTY,
          value: null,
          logicalOperator: LogicalOperator.AND,
        },
      ]);

      expect(component['filterCount']()).toBe(1);
    });
  });

  describe('Change Detection', () => {
    beforeEach(async () => {
      const modalData: FilterSortModalData = {
        initialTab: 'filter',
        config: mockConfig,
        currentFilters: [],
        currentSorts: [],
      };
      await createComponent(modalData);
    });

    it('should detect filter changes', () => {
      const initial = [mockFilterCondition];
      const changed = [{ ...mockFilterCondition, value: 'changed' }];

      expect(component['haveConditionsChanged'](changed, initial)).toBe(true);
    });

    it('should detect no changes when filters are identical', () => {
      const initial = [mockFilterCondition];
      const same = [mockFilterCondition];

      expect(component['haveConditionsChanged'](same, initial)).toBe(false);
    });

    it('should detect sort changes', () => {
      const initial = [mockSortCondition];
      const changed = [{ ...mockSortCondition, direction: SortDirection.DESC }];

      expect(component['haveConditionsChanged'](changed, initial)).toBe(true);
    });

    it('should detect changes when conditions are added', () => {
      const initial: FilterCondition[] = [];
      const changed = [mockFilterCondition];

      expect(component['haveConditionsChanged'](changed, initial)).toBe(true);
    });

    it('should detect changes when conditions are removed', () => {
      const initial = [mockFilterCondition];
      const changed: FilterCondition[] = [];

      expect(component['haveConditionsChanged'](changed, initial)).toBe(true);
    });
  });
});
