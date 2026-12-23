import { applyFilters, applySorts } from './filter-sort.utils';
import {
  FilterCondition,
  SortCondition,
  FilterSortConfig,
  TextFilterRelation,
  StatusFilterRelation,
  NumberFilterRelation,
  SelectFilterRelation,
  DateFilterRelation,
  LogicalOperator,
  SortDirection,
  FilterCategoryType,
} from '../types/filter-sort.types';

describe('filter-sort.utils', () => {
  const mockConfig: FilterSortConfig = {
    columns: [
      { label: 'Nom', fieldKey: 'name', type: FilterCategoryType.TEXT },
      { label: 'Surface', fieldKey: 'surface', type: FilterCategoryType.NUMBER },
      {
        label: 'Statut',
        fieldKey: 'status',
        type: FilterCategoryType.STATUS,
        options: [
          { label: 'Actif', value: 'actif' },
          { label: 'Inactif', value: 'inactif' },
        ],
      },
      {
        label: 'Usage',
        fieldKey: 'usage',
        type: FilterCategoryType.SELECT,
        options: [
          { label: 'Mairie', value: 'MAIRIE' },
          { label: 'École', value: 'ECOLE' },
          { label: 'Piscine', value: 'PISCINE' },
        ],
      },
      {
        label: 'Commune',
        fieldKey: 'commune',
        type: FilterCategoryType.SELECT,
        options: [
          { label: 'Paris (75001)', value: 'Paris (75001)' },
          { label: 'Lyon (69001)', value: 'Lyon (69001)' },
          { label: 'Marseille (13001)', value: 'Marseille (13001)' },
        ],
      },
      {
        label: 'Dernier accès',
        fieldKey: 'lastLoginAt',
        type: FilterCategoryType.DATE,
      },
    ],
  };

  const mockData = [
    {
      name: 'Site A',
      surface: 1000,
      status: 'actif',
      usage: 'MAIRIE',
      commune: 'Paris (75001)',
    },
    {
      name: 'Site B',
      surface: 750,
      status: 'inactif',
      usage: 'ECOLE',
      commune: 'Lyon (69001)',
    },
    {
      name: 'Site C',
      surface: 1500,
      status: 'actif',
      usage: 'PISCINE',
      commune: 'Marseille (13001)',
    },
    {
      name: 'Site D',
      surface: 900,
      status: 'actif',
      usage: 'MAIRIE',
      commune: 'Paris (75001)',
    },
  ];

  describe('applyFilters', () => {
    it('should return all data when no filters are applied', () => {
      const result = applyFilters(mockData, [], mockConfig);
      expect(result).toEqual(mockData);
    });

    describe('Text Filters', () => {
      it('should filter by text equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Nom',
            relation: TextFilterRelation.EQUALS,
            value: 'Site A',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site A');
      });

      it('should filter by text contains', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Nom',
            relation: TextFilterRelation.CONTAINS,
            value: 'Site',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(4); // All sites contain 'Site'
        expect(result.every((r) => r.name.includes('Site'))).toBe(true);
      });

      it('should filter by text not equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Nom',
            relation: TextFilterRelation.NOT_EQUALS,
            value: 'Site A',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(3);
        expect(result.every((r) => r.name !== 'Site A')).toBe(true);
      });

      it('should filter by text not contains', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Nom',
            relation: TextFilterRelation.NOT_CONTAINS,
            value: 'C',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(3); // Site A, Site B, and Site D (only Site C contains 'C')
        expect(result.every((r) => !r.name.includes('C'))).toBe(true);
      });
    });

    describe('Number Filters', () => {
      it('should filter by number equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.EQUALS,
            value: 1000,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].surface).toBe(1000);
      });

      it('should filter by number greater than', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.GREATER_THAN,
            value: 900,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2); // 1000 and 1500
        expect(result.every((r) => r.surface > 900)).toBe(true);
      });

      it('should filter by number less than', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.LESS_THAN,
            value: 1000,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2); // 750 and 900
        expect(result.every((r) => r.surface < 1000)).toBe(true);
      });

      it('should filter by number greater than or equal', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.GREATER_THAN_OR_EQUAL,
            value: 1000,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2); // 1000 and 1500
        expect(result.every((r) => r.surface >= 1000)).toBe(true);
      });

      it('should filter by number less than or equal', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.LESS_THAN_OR_EQUAL,
            value: 900,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2); // 750 and 900
        expect(result.every((r) => r.surface <= 900)).toBe(true);
      });

      it('should filter by number is empty with null value', () => {
        const dataWithNull = [
          ...mockData,
          { name: 'Site E', surface: null, status: 'actif' },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithNull, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site E');
      });

      it('should filter by number is empty with undefined value', () => {
        const dataWithUndefined = [
          ...mockData,
          { name: 'Site F', surface: undefined, status: 'inactif' },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithUndefined, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site F');
      });

      it('should filter by number is empty with both null and undefined values', () => {
        const dataWithNullAndUndefined = [
          ...mockData,
          { name: 'Site E', surface: null, status: 'actif' },
          { name: 'Site F', surface: undefined, status: 'inactif' },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithNullAndUndefined, conditions, mockConfig);
        expect(result.length).toBe(2);
        expect(result.map((r) => r.name).sort()).toEqual(['Site E', 'Site F']);
      });
    });

    describe('Status Filters', () => {
      it('should filter by status equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Statut',
            relation: StatusFilterRelation.EQUALS,
            value: 'actif',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(3);
        expect(result.every((r) => r.status === 'actif')).toBe(true);
      });

      it('should filter by status not equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Statut',
            relation: StatusFilterRelation.NOT_EQUALS,
            value: 'actif',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].status).toBe('inactif');
      });

      it('should filter by status is one of', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Statut',
            relation: StatusFilterRelation.IS_ONE_OF,
            value: ['actif'],
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(3);
        expect(result.every((r) => r.status === 'actif')).toBe(true);
      });
    });

    describe('Select Filters', () => {
      it('should filter by select equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Usage',
            relation: SelectFilterRelation.EQUALS,
            value: 'MAIRIE',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2);
        expect(result.every((r) => r.usage === 'MAIRIE')).toBe(true);
      });

      it('should filter by select not equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Usage',
            relation: SelectFilterRelation.NOT_EQUALS,
            value: 'MAIRIE',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2);
        expect(result.every((r) => r.usage !== 'MAIRIE')).toBe(true);
      });

      it('should filter by select is empty with null value', () => {
        const dataWithNull = [
          ...mockData,
          { name: 'Site E', surface: 800, status: 'actif', usage: null, commune: null },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Usage',
            relation: SelectFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithNull, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site E');
      });

      it('should filter by select is empty with empty string value', () => {
        const dataWithEmpty = [
          ...mockData,
          { name: 'Site F', surface: 600, status: 'inactif', usage: '', commune: '' },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Usage',
            relation: SelectFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithEmpty, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site F');
      });

      it('should filter by select is not empty', () => {
        const dataWithNull = [
          ...mockData,
          { name: 'Site E', surface: 800, status: 'actif', usage: null, commune: null },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Usage',
            relation: SelectFilterRelation.IS_NOT_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithNull, conditions, mockConfig);
        expect(result.length).toBe(4);
        expect(result.every((r) => r.usage !== null && r.usage !== '')).toBe(true);
      });
    });

    describe('Commune Filters (SELECT with dynamic options)', () => {
      it('should filter by commune equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Commune',
            relation: SelectFilterRelation.EQUALS,
            value: 'Paris (75001)',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2);
        expect(result.every((r) => r.commune === 'Paris (75001)')).toBe(true);
      });

      it('should filter by commune not equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Commune',
            relation: SelectFilterRelation.NOT_EQUALS,
            value: 'Paris (75001)',
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2);
        expect(result.every((r) => r.commune !== 'Paris (75001)')).toBe(true);
      });

      it('should filter by commune is empty', () => {
        const dataWithNull = [
          ...mockData,
          {
            name: 'Site E',
            surface: 800,
            status: 'actif',
            usage: 'MAIRIE',
            commune: null,
          },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Commune',
            relation: SelectFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithNull, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site E');
      });

      it('should filter by commune is not empty', () => {
        const dataWithNull = [
          ...mockData,
          {
            name: 'Site E',
            surface: 800,
            status: 'actif',
            usage: 'MAIRIE',
            commune: null,
          },
        ];
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Commune',
            relation: SelectFilterRelation.IS_NOT_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dataWithNull, conditions, mockConfig);
        expect(result.length).toBe(4);
        expect(result.every((r) => r.commune !== null && r.commune !== '')).toBe(true);
      });
    });

    describe('Date Filters', () => {
      const dateData = [
        { name: 'Site A', lastLoginAt: '2025-05-15T10:30:00.000Z' },
        { name: 'Site B', lastLoginAt: '2026-01-10T08:00:00.000Z' },
        { name: 'Site C', lastLoginAt: '2024-12-01T23:59:59.000Z' },
        { name: 'Site D', lastLoginAt: null },
        { name: 'Site E', lastLoginAt: '' },
      ];

      it('should filter by date equals (day-only comparison)', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.EQUALS,
            value: '2025-05-15',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site A');
      });

      it('should filter by date not equals', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.NOT_EQUALS,
            value: '2025-05-15',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.map((r) => r.name).sort()).toEqual(['Site B', 'Site C']);
      });

      it('should filter by date before', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.BEFORE,
            value: '2025-05-15',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site C');
      });

      it('should filter by date after', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.AFTER,
            value: '2025-05-15',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.length).toBe(1);
        expect(result[0].name).toBe('Site B');
      });

      it('should filter by date on or before', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.ON_OR_BEFORE,
            value: '2025-05-15',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.map((r) => r.name).sort()).toEqual(['Site A', 'Site C']);
      });

      it('should filter by date on or after', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.ON_OR_AFTER,
            value: '2025-05-15',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.map((r) => r.name).sort()).toEqual(['Site A', 'Site B']);
      });

      it('should filter by date is empty (matches null and empty string)', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.IS_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.map((r) => r.name).sort()).toEqual(['Site D', 'Site E']);
      });

      it('should filter by date is not empty', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.IS_NOT_EMPTY,
            value: null,
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        expect(result.map((r) => r.name).sort()).toEqual(['Site A', 'Site B', 'Site C']);
      });

      it('should exclude rows with null date when comparing with a value', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            relation: DateFilterRelation.BEFORE,
            value: '2026-12-31',
          },
        ];

        const result = applyFilters(dateData, conditions, mockConfig);
        // Site D (null) and Site E ('') are excluded
        expect(result.map((r) => r.name).sort()).toEqual(['Site A', 'Site B', 'Site C']);
      });
    });

    describe('Logical Operators', () => {
      it('should apply AND operator correctly', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Statut',
            relation: StatusFilterRelation.EQUALS,
            value: 'actif',
            logicalOperator: undefined,
          },
          {
            id: '2',
            category: 'Surface',
            relation: NumberFilterRelation.GREATER_THAN,
            value: 900,
            logicalOperator: LogicalOperator.AND,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2); // Site A (1000, actif) and Site C (1500, actif)
      });

      it('should apply OR operator correctly', () => {
        const conditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Surface',
            relation: NumberFilterRelation.EQUALS,
            value: 750,
            logicalOperator: undefined,
          },
          {
            id: '2',
            category: 'Surface',
            relation: NumberFilterRelation.EQUALS,
            value: 1500,
            logicalOperator: LogicalOperator.OR,
          },
        ];

        const result = applyFilters(mockData, conditions, mockConfig);
        expect(result.length).toBe(2); // Site B (750) and Site C (1500)
      });
    });
  });

  describe('applySorts', () => {
    it('should return data as-is when no sorts are applied', () => {
      const result = applySorts(mockData, [], mockConfig);
      expect(result).toEqual(mockData);
    });

    it('should sort text ascending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Nom',
          direction: SortDirection.ASC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].name).toBe('Site A');
      expect(result[1].name).toBe('Site B');
      expect(result[2].name).toBe('Site C');
      expect(result[3].name).toBe('Site D');
    });

    it('should sort text descending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Nom',
          direction: SortDirection.DESC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].name).toBe('Site D');
      expect(result[1].name).toBe('Site C');
      expect(result[2].name).toBe('Site B');
      expect(result[3].name).toBe('Site A');
    });

    it('should sort numbers ascending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Surface',
          direction: SortDirection.ASC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].surface).toBe(750);
      expect(result[1].surface).toBe(900);
      expect(result[2].surface).toBe(1000);
      expect(result[3].surface).toBe(1500);
    });

    it('should sort numbers descending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Surface',
          direction: SortDirection.DESC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].surface).toBe(1500);
      expect(result[1].surface).toBe(1000);
      expect(result[2].surface).toBe(900);
      expect(result[3].surface).toBe(750);
    });

    it('should apply multi-level sorting', () => {
      const dataWithDuplicates = [
        ...mockData,
        {
          name: 'Site A',
          surface: 500,
          status: 'inactif',
          usage: 'ECOLE',
          commune: 'Lyon (69001)',
        },
      ];

      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Nom',
          direction: SortDirection.ASC,
          order: 0,
        },
        {
          id: '2',
          category: 'Surface',
          direction: SortDirection.DESC,
          order: 1,
        },
      ];

      const result = applySorts(dataWithDuplicates, conditions, mockConfig);

      // Site A entries should be sorted, with larger surface first
      const siteAs = result.filter((r) => r.name === 'Site A');
      expect(siteAs[0].surface).toBe(1000);
      expect(siteAs[1].surface).toBe(500);
    });

    it('should sort select ascending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Usage',
          direction: SortDirection.ASC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].usage).toBe('ECOLE');
      expect(result[1].usage).toBe('MAIRIE');
      expect(result[2].usage).toBe('MAIRIE');
      expect(result[3].usage).toBe('PISCINE');
    });

    it('should sort select descending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Usage',
          direction: SortDirection.DESC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].usage).toBe('PISCINE');
      expect(result[1].usage).toBe('MAIRIE');
      expect(result[2].usage).toBe('MAIRIE');
      expect(result[3].usage).toBe('ECOLE');
    });

    it('should sort commune ascending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Commune',
          direction: SortDirection.ASC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].commune).toBe('Lyon (69001)');
      expect(result[1].commune).toBe('Marseille (13001)');
      expect(result[2].commune).toBe('Paris (75001)');
      expect(result[3].commune).toBe('Paris (75001)');
    });

    it('should sort commune descending', () => {
      const conditions: SortCondition[] = [
        {
          id: '1',
          category: 'Commune',
          direction: SortDirection.DESC,
          order: 0,
        },
      ];

      const result = applySorts(mockData, conditions, mockConfig);
      expect(result[0].commune).toBe('Paris (75001)');
      expect(result[1].commune).toBe('Paris (75001)');
      expect(result[2].commune).toBe('Marseille (13001)');
      expect(result[3].commune).toBe('Lyon (69001)');
    });

    describe('Date sorting', () => {
      const dateData = [
        { name: 'Site A', lastLoginAt: '2025-05-15T10:30:00.000Z' },
        { name: 'Site B', lastLoginAt: '2026-01-10T08:00:00.000Z' },
        { name: 'Site C', lastLoginAt: '2024-12-01T23:59:59.000Z' },
        { name: 'Site D', lastLoginAt: null },
      ];

      it('should sort dates ascending (chronological), null values first', () => {
        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            direction: SortDirection.ASC,
            order: 0,
          },
        ];

        const result = applySorts(dateData, conditions, mockConfig);
        expect(result[0].name).toBe('Site D'); // null en premier
        expect(result[1].name).toBe('Site C'); // 2024-12-01
        expect(result[2].name).toBe('Site A'); // 2025-05-15
        expect(result[3].name).toBe('Site B'); // 2026-01-10
      });

      it('should sort dates descending (antéchronological), null values last', () => {
        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            direction: SortDirection.DESC,
            order: 0,
          },
        ];

        const result = applySorts(dateData, conditions, mockConfig);
        expect(result[0].name).toBe('Site B'); // 2026-01-10
        expect(result[1].name).toBe('Site A'); // 2025-05-15
        expect(result[2].name).toBe('Site C'); // 2024-12-01
        expect(result[3].name).toBe('Site D'); // null en dernier
      });

      it('should treat empty string and invalid dates as empty (grouped with null)', () => {
        const data = [
          { name: 'Valid', lastLoginAt: '2025-05-15T10:30:00.000Z' },
          { name: 'Empty', lastLoginAt: '' },
          { name: 'Invalid', lastLoginAt: 'pas une date' },
          { name: 'Null', lastLoginAt: null },
        ];
        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Dernier accès',
            direction: SortDirection.ASC,
            order: 0,
          },
        ];

        const result = applySorts(data, conditions, mockConfig);
        // Empty/Invalid/Null en premier (groupées), Valid en dernier
        expect(result[3].name).toBe('Valid');
        expect(['Empty', 'Invalid', 'Null']).toContain(result[0].name as string);
      });
    });

    describe('Case insensitive sorting', () => {
      it('should sort text case-insensitively ascending', () => {
        const dataWithMixedCase = [
          {
            name: 'école',
            surface: 100,
            status: 'actif',
            usage: 'ECOLE',
            commune: 'Paris',
          },
          {
            name: 'Aéroport',
            surface: 200,
            status: 'actif',
            usage: 'MAIRIE',
            commune: 'Lyon',
          },
          {
            name: 'zoo',
            surface: 300,
            status: 'actif',
            usage: 'PISCINE',
            commune: 'Marseille',
          },
          {
            name: 'Bibliothèque',
            surface: 400,
            status: 'actif',
            usage: 'MAIRIE',
            commune: 'Nice',
          },
        ];

        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Nom',
            direction: SortDirection.ASC,
            order: 0,
          },
        ];

        const result = applySorts(dataWithMixedCase, conditions, mockConfig);
        expect(result[0].name).toBe('Aéroport');
        expect(result[1].name).toBe('Bibliothèque');
        expect(result[2].name).toBe('école');
        expect(result[3].name).toBe('zoo');
      });

      it('should sort text case-insensitively descending', () => {
        const dataWithMixedCase = [
          {
            name: 'école',
            surface: 100,
            status: 'actif',
            usage: 'ECOLE',
            commune: 'Paris',
          },
          {
            name: 'Aéroport',
            surface: 200,
            status: 'actif',
            usage: 'MAIRIE',
            commune: 'Lyon',
          },
          {
            name: 'zoo',
            surface: 300,
            status: 'actif',
            usage: 'PISCINE',
            commune: 'Marseille',
          },
          {
            name: 'Bibliothèque',
            surface: 400,
            status: 'actif',
            usage: 'MAIRIE',
            commune: 'Nice',
          },
        ];

        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Nom',
            direction: SortDirection.DESC,
            order: 0,
          },
        ];

        const result = applySorts(dataWithMixedCase, conditions, mockConfig);
        expect(result[0].name).toBe('zoo');
        expect(result[1].name).toBe('école');
        expect(result[2].name).toBe('Bibliothèque');
        expect(result[3].name).toBe('Aéroport');
      });

      it('should sort select case-insensitively ascending', () => {
        const dataWithMixedCase = [
          {
            name: 'Site 1',
            surface: 100,
            status: 'actif',
            usage: 'école',
            commune: 'Paris',
          },
          {
            name: 'Site 2',
            surface: 200,
            status: 'actif',
            usage: 'MAIRIE',
            commune: 'Lyon',
          },
          {
            name: 'Site 3',
            surface: 300,
            status: 'actif',
            usage: 'Piscine',
            commune: 'Marseille',
          },
        ];

        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Usage',
            direction: SortDirection.ASC,
            order: 0,
          },
        ];

        const result = applySorts(dataWithMixedCase, conditions, mockConfig);
        expect(result[0].usage).toBe('école');
        expect(result[1].usage).toBe('MAIRIE');
        expect(result[2].usage).toBe('Piscine');
      });

      it('should handle null and empty values in case-insensitive sort ASC (empty last)', () => {
        const dataWithNulls = [
          {
            name: 'Zoo',
            surface: 100,
            status: 'actif',
            usage: 'ECOLE',
            commune: 'Paris',
          },
          { name: null, surface: 200, status: 'actif', usage: 'MAIRIE', commune: 'Lyon' },
          {
            name: 'Aéroport',
            surface: 300,
            status: 'actif',
            usage: 'PISCINE',
            commune: 'Marseille',
          },
          { name: '', surface: 400, status: 'actif', usage: 'MAIRIE', commune: 'Nice' },
        ];

        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Nom',
            direction: SortDirection.ASC,
            order: 0,
          },
        ];

        const result = applySorts(dataWithNulls, conditions, mockConfig);
        // En ASC, les valeurs nulles/vides doivent être triées en dernier
        expect(result[0].name).toBe('Aéroport');
        expect(result[1].name).toBe('Zoo');
        expect(result[2].name).toBe(null);
        expect(result[3].name).toBe('');
      });

      it('should handle null and empty values in case-insensitive sort DESC (empty first)', () => {
        const dataWithNulls = [
          {
            name: 'Zoo',
            surface: 100,
            status: 'actif',
            usage: 'ECOLE',
            commune: 'Paris',
          },
          { name: null, surface: 200, status: 'actif', usage: 'MAIRIE', commune: 'Lyon' },
          {
            name: 'Aéroport',
            surface: 300,
            status: 'actif',
            usage: 'PISCINE',
            commune: 'Marseille',
          },
          { name: '', surface: 400, status: 'actif', usage: 'MAIRIE', commune: 'Nice' },
        ];

        const conditions: SortCondition[] = [
          {
            id: '1',
            category: 'Nom',
            direction: SortDirection.DESC,
            order: 0,
          },
        ];

        const result = applySorts(dataWithNulls, conditions, mockConfig);
        // En DESC, les valeurs nulles/vides sont en premier
        expect(result[0].name).toBe(null);
        expect(result[1].name).toBe('');
        expect(result[2].name).toBe('Zoo');
        expect(result[3].name).toBe('Aéroport');
      });

      it('should sort case-insensitively after filtering', () => {
        const dataWithMixedCase = [
          {
            name: 'école',
            surface: 1000,
            status: 'actif',
            usage: 'ECOLE',
            commune: 'Paris',
          },
          {
            name: 'Aéroport',
            surface: 500,
            status: 'inactif',
            usage: 'MAIRIE',
            commune: 'Lyon',
          },
          {
            name: 'zoo',
            surface: 1500,
            status: 'actif',
            usage: 'PISCINE',
            commune: 'Marseille',
          },
          {
            name: 'Bibliothèque',
            surface: 800,
            status: 'actif',
            usage: 'MAIRIE',
            commune: 'Nice',
          },
        ];

        const filterConditions: FilterCondition[] = [
          {
            id: '1',
            category: 'Statut',
            relation: StatusFilterRelation.EQUALS,
            value: 'actif',
          },
        ];

        const sortConditions: SortCondition[] = [
          {
            id: '1',
            category: 'Nom',
            direction: SortDirection.ASC,
            order: 0,
          },
        ];

        let result = applyFilters(dataWithMixedCase, filterConditions, mockConfig);
        result = applySorts(result, sortConditions, mockConfig);

        expect(result.length).toBe(3);
        expect(result[0].name).toBe('Bibliothèque');
        expect(result[1].name).toBe('école');
        expect(result[2].name).toBe('zoo');
      });
    });
  });

  describe('Combined Filters and Sorts', () => {
    it('should apply both filters and sorts', () => {
      const filterConditions: FilterCondition[] = [
        {
          id: '1',
          category: 'Statut',
          relation: StatusFilterRelation.EQUALS,
          value: 'actif',
        },
      ];

      const sortConditions: SortCondition[] = [
        {
          id: '1',
          category: 'Surface',
          direction: SortDirection.DESC,
          order: 0,
        },
      ];

      let result = applyFilters(mockData, filterConditions, mockConfig);
      result = applySorts(result, sortConditions, mockConfig);

      expect(result.length).toBe(3);
      expect(result[0].surface).toBe(1500); // Site C
      expect(result[1].surface).toBe(1000); // Site A
      expect(result[2].surface).toBe(900); // Site D
      expect(result.every((r) => r.status === 'actif')).toBe(true);
    });
  });
});
