import { SiteTableRow } from '@features/site-table/site-table.model';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import {
  LogicalOperator,
  NumberFilterRelation,
  SelectFilterRelation,
  StatusFilterRelation,
  TextFilterRelation,
} from '@shared/types/filter-sort.types';
import { Site } from '@domains/sites/sites.models';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import {
  applySitesFilters,
  buildSitesFilterOptions,
  communeOptionsOnPerimeter,
  conditionsToMapFilters,
  countActiveMapFilterCategories,
  energyTypeCodesOnPerimeter,
  niveauxHpeOnPerimeter,
  usageCodesOnPerimeter,
  formModelToState,
  mapFiltersToConditions,
  normalizeSitesFilterConditions,
  parseSurface,
  stateToFormModel,
} from './sites-filters.utils';
import {
  EMPTY_SITES_FILTERS,
  EMPTY_SITES_FILTERS_FORM,
  SITES_FILTER_LABELS,
  SITES_SURFACE_FILTER_COLUMN,
} from './sites-filters.models';

function createRow(overrides: Partial<SiteTableRow> = {}): SiteTableRow {
  return {
    id: 'site-1',
    nom: 'Site test',
    commune: 'Paris',
    adresse: '1 rue Test',
    adresseManquante: false,
    notLocated: false,
    usage: 'administratif',
    niveauHpe: NiveauHpe.NonRenseigne,
    surface: 500,
    consommation: null,
    isExpanded: false,
    isSubRow: false,
    op: 'op-1',
    ...overrides,
  };
}

describe('sites-filters.utils', () => {
  describe('filter options', () => {
    const site = (id: string, overrides: Partial<Site> = {}): Site =>
      ({
        id,
        usagePrincipal: 'autres',
        niveauHpe: NiveauHpe.NonRenseigne,
        adressePrincipale: null,
        adresseManuelle: null,
        adresseImport: null,
        ...overrides,
      }) as Site;

    it('should list the communes shown in the table, imported addresses included', () => {
      const sites = [
        site('ban', {
          adressePrincipale: { nomCommune: 'Vincennes', codePostal: '94300' },
        } as Partial<Site>),
        site('import', {
          adresseImport: {
            label: '2, Rue B',
            codePostal: '92240',
            nomCommune: 'Malakoff',
          },
        }),
        site('doublon', {
          adresseImport: {
            label: '3, Rue C',
            codePostal: '92240',
            nomCommune: 'Malakoff',
          },
        }),
        site('manuelle', { adresseManuelle: '1 chemin manuel 06300 Nice' }),
      ];

      expect(communeOptionsOnPerimeter(sites)).toEqual([
        { value: 'Malakoff (92240)', label: 'Malakoff (92240)' },
        { value: 'Vincennes (94300)', label: 'Vincennes (94300)' },
      ]);
    });

    it('should only offer the values carried by the sites of the perimeter', () => {
      const typeEnergies = [
        { code: 'elec', label: 'Électricité', iconName: 'elec' },
        { code: 'gaz', label: 'Gaz', iconName: 'gaz' },
      ] as unknown as TypeEnergie[];
      const energyTypesBySiteId = new Map([
        ['ecole', ['gaz']],
        ['hors-perimetre', ['elec']],
      ]);

      const options = buildSitesFilterOptions(
        [site('ecole', { usagePrincipal: 'ecole', niveauHpe: NiveauHpe.Atteint })],
        energyTypesBySiteId,
        typeEnergies,
      );

      expect(options.usageOptions.map(({ value }) => value)).toEqual(['ecole']);
      expect(options.energySelectOptions.map(({ value }) => value)).toEqual(['gaz']);
      expect(options.niveauHpeOptions.map(({ value }) => value)).toEqual([
        NiveauHpe.Atteint,
      ]);
    });
  });

  it('should convert map filters to conditions and back', () => {
    const state = {
      ...EMPTY_SITES_FILTERS,
      energyTypes: ['electricite'],
      usages: ['administratif'],
      surfaceMin: 100,
      surfaceMax: 1000,
    };

    const conditions = mapFiltersToConditions(state);
    const parsed = conditionsToMapFilters(conditions);

    expect(parsed).toEqual(state);
    expect(countActiveMapFilterCategories(state)).toBe(3);
  });

  it('should emit surface conditions on the shared table column category', () => {
    const conditions = mapFiltersToConditions({
      ...EMPTY_SITES_FILTERS,
      surfaceMin: 100,
      surfaceMax: 500,
    });

    expect(conditions).toEqual([
      expect.objectContaining({
        category: SITES_SURFACE_FILTER_COLUMN.label,
        relation: NumberFilterRelation.GREATER_THAN_OR_EQUAL,
        value: 100,
      }),
      expect.objectContaining({
        category: SITES_SURFACE_FILTER_COLUMN.label,
        relation: NumberFilterRelation.LESS_THAN_OR_EQUAL,
        value: 500,
      }),
    ]);
  });

  it('should normalize the legacy surface category of saved views', () => {
    const savedConditions = [
      {
        id: 'map-surface-min',
        category: SITES_FILTER_LABELS.SURFACE,
        relation: NumberFilterRelation.GREATER_THAN_OR_EQUAL,
        value: 100,
      },
      {
        id: 'map-usages',
        category: SITES_FILTER_LABELS.USAGES,
        relation: NumberFilterRelation.EQUALS,
        value: 'ecole',
      },
    ];

    const normalized = normalizeSitesFilterConditions(savedConditions);

    expect(normalized[0].category).toBe(SITES_SURFACE_FILTER_COLUMN.label);
    expect(normalized[1]).toBe(savedConditions[1]);
    expect(conditionsToMapFilters(normalized).surfaceMin).toBe(100);
  });

  it('should filter sites by usages and surface', () => {
    const rows = [
      createRow({ id: '1', usage: 'administratif', surface: 200 }),
      createRow({ id: '2', usage: 'ecole', surface: 800 }),
    ];

    const conditions = mapFiltersToConditions({
      ...EMPTY_SITES_FILTERS,
      usages: ['administratif'],
      surfaceMin: 150,
    });

    const filtered = applySitesFilters(rows, conditions, {
      energyTypesBySiteId: new Map(),
    });

    expect(filtered.map((row) => row.id)).toEqual(['1']);
  });

  it('should filter sites by energy types from attached pdls', () => {
    const rows = [createRow({ id: 'site-a' }), createRow({ id: 'site-b' })];

    const conditions = mapFiltersToConditions({
      ...EMPTY_SITES_FILTERS,
      energyTypes: ['electricite'],
    });

    const filtered = applySitesFilters(rows, conditions, {
      energyTypesBySiteId: new Map([
        ['site-a', ['electricite', 'gaz_reseau']],
        ['site-b', ['bois']],
      ]),
    });

    expect(filtered.map((row) => row.id)).toEqual(['site-a']);
  });

  it('intersects energy, usage and surface, then widens when one filter is removed', () => {
    const rows = [
      createRow({ id: 'match', usage: 'ecole', surface: 300 }),
      createRow({ id: 'wrong-usage', usage: 'administratif', surface: 300 }),
      createRow({ id: 'wrong-surface', usage: 'ecole', surface: 50 }),
      createRow({ id: 'wrong-energy', usage: 'ecole', surface: 300 }),
    ];
    const enrichment = {
      energyTypesBySiteId: new Map<string, readonly string[]>([
        ['match', ['electricite']],
        ['wrong-usage', ['electricite']],
        ['wrong-surface', ['electricite']],
        ['wrong-energy', ['bois']],
      ]),
    };
    const combined = {
      ...EMPTY_SITES_FILTERS,
      energyTypes: ['electricite'],
      usages: ['ecole'],
      surfaceMin: 100,
      surfaceMax: 500,
    };

    expect(
      applySitesFilters(rows, mapFiltersToConditions(combined), enrichment).map(
        (row) => row.id,
      ),
    ).toEqual(['match']);

    const withoutUsage = { ...combined, usages: [] };
    expect(
      applySitesFilters(rows, mapFiltersToConditions(withoutUsage), enrichment)
        .map((row) => row.id)
        .sort(),
    ).toEqual(['match', 'wrong-usage']);
  });

  it('lists only energy types present on the perimeter', () => {
    const codes = energyTypeCodesOnPerimeter(
      new Map<string, readonly string[]>([
        ['site-a', ['electricite', 'gaz_reseau']],
        ['site-b', ['electricite']],
      ]),
    );

    expect([...codes].sort()).toEqual(['electricite', 'gaz_reseau']);
  });

  it('lists only usages present on the perimeter', () => {
    const codes = usageCodesOnPerimeter([
      { usagePrincipal: 'ecole' },
      { usagePrincipal: 'mairie' },
      { usagePrincipal: 'ecole' },
      { usagePrincipal: null },
      {},
    ]);

    expect([...codes].sort()).toEqual(['ecole', 'mairie']);
  });
  describe('filter options – selected values', () => {
    it('should keep the ticked values that no site of the perimeter carries', () => {
      const typeEnergies = [
        { code: 'elec', label: 'Électricité', iconName: 'elec' },
      ] as unknown as TypeEnergie[];

      const options = buildSitesFilterOptions([], new Map(), typeEnergies, {
        ...EMPTY_SITES_FILTERS,
        usages: ['ecole'],
        energyTypes: ['elec'],
        communes: ['Lyon (69001)'],
        niveauxHpe: [NiveauHpe.Atteint],
      });

      expect(options.usageOptions.map(({ value }) => value)).toEqual(['ecole']);
      expect(options.energySelectOptions.map(({ value }) => value)).toEqual(['elec']);
      expect(options.communeOptions).toEqual([
        { value: 'Lyon (69001)', label: 'Lyon (69001)' },
      ]);
      expect(options.niveauHpeOptions.map(({ value }) => value)).toEqual([
        NiveauHpe.Atteint,
      ]);
    });
  });

  describe('legacy view conditions', () => {
    const surface = (
      relation: NumberFilterRelation,
      value: number,
      logicalOperator?: LogicalOperator,
    ) => ({
      id: `surface-${relation}-${value}`,
      category: 'Surface',
      relation,
      value,
      logicalOperator,
    });

    it('should merge several conditions on the same category', () => {
      const state = conditionsToMapFilters([
        {
          id: 'u1',
          category: 'Usage',
          relation: SelectFilterRelation.EQUALS,
          value: 'ecole',
        },
        {
          id: 'u2',
          category: 'Usage',
          relation: SelectFilterRelation.EQUALS,
          value: 'mairie',
          logicalOperator: LogicalOperator.OR,
        },
        {
          id: 'u3',
          category: 'Usage',
          relation: SelectFilterRelation.EQUALS,
          value: 'ecole',
        },
      ]);

      expect(state.usages).toEqual(['ecole', 'mairie']);
    });

    it('should keep the value of a strict surface bound', () => {
      const state = conditionsToMapFilters([
        surface(NumberFilterRelation.GREATER_THAN, 100.5),
        surface(NumberFilterRelation.LESS_THAN, 0, LogicalOperator.AND),
      ]);

      expect(state.surfaceMin).toBe(100.5);
      expect(state.surfaceMax).toBe(0);
    });

    it('should intersect surface bounds joined with « et »', () => {
      const state = conditionsToMapFilters([
        surface(NumberFilterRelation.GREATER_THAN_OR_EQUAL, 100),
        surface(NumberFilterRelation.GREATER_THAN_OR_EQUAL, 200, LogicalOperator.AND),
        surface(NumberFilterRelation.LESS_THAN_OR_EQUAL, 500, LogicalOperator.AND),
      ]);

      expect(state.surfaceMin).toBe(200);
      expect(state.surfaceMax).toBe(500);
    });

    it('should widen surface bounds joined with « ou » instead of matching no site', () => {
      const state = conditionsToMapFilters([
        surface(NumberFilterRelation.LESS_THAN, 100),
        surface(NumberFilterRelation.GREATER_THAN, 1000, LogicalOperator.OR),
      ]);

      expect(state.surfaceMin).toBeNull();
      expect(state.surfaceMax).toBeNull();
    });

    it('should cover two closed surface ranges joined with « ou »', () => {
      const state = conditionsToMapFilters([
        surface(NumberFilterRelation.EQUALS, 100),
        surface(NumberFilterRelation.EQUALS, 300, LogicalOperator.OR),
      ]);

      expect(state.surfaceMin).toBe(100);
      expect(state.surfaceMax).toBe(300);
    });
  });

  describe('communes and energy performance', () => {
    it('should convert communes and HPE levels to conditions and back', () => {
      const state = {
        ...EMPTY_SITES_FILTERS,
        communes: ['Malakoff (92240)'],
        niveauxHpe: [NiveauHpe.Atteint, NiveauHpe.EnCours],
      };

      const conditions = mapFiltersToConditions(state);

      expect(conditions.map(({ category }) => category)).toEqual([
        SITES_FILTER_LABELS.COMMUNES,
        SITES_FILTER_LABELS.NIVEAUX_HPE,
      ]);
      expect(conditionsToMapFilters(conditions)).toEqual(state);
      expect(countActiveMapFilterCategories(state)).toBe(2);
    });

    it('should read the single-value conditions of saved views', () => {
      const state = conditionsToMapFilters([
        {
          id: 'c1',
          category: 'Commune',
          relation: SelectFilterRelation.EQUALS,
          value: 'Malakoff (92240)',
        },
        {
          id: 'c2',
          category: 'Performance énergétique',
          relation: SelectFilterRelation.EQUALS,
          value: NiveauHpe.Atteint,
        },
      ]);

      expect(state.communes).toEqual(['Malakoff (92240)']);
      expect(state.niveauxHpe).toEqual([NiveauHpe.Atteint]);
    });

    it('should ignore the negations and the categories of the former advanced filters', () => {
      const state = conditionsToMapFilters([
        {
          id: 'c1',
          category: 'Usage',
          relation: StatusFilterRelation.IS_NONE_OF,
          value: ['ecole'],
        },
        {
          id: 'c2',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'mairie',
        },
      ]);

      expect(state).toEqual(EMPTY_SITES_FILTERS);
    });

    it('should filter sites by commune and HPE level', () => {
      const rows = [
        createRow({ id: 'a', commune: 'Malakoff (92240)', niveauHpe: NiveauHpe.Atteint }),
        createRow({
          id: 'b',
          commune: 'Malakoff (92240)',
          niveauHpe: NiveauHpe.NonAtteint,
        }),
        createRow({
          id: 'c',
          commune: 'Vincennes (94300)',
          niveauHpe: NiveauHpe.Atteint,
        }),
      ];
      const conditions = mapFiltersToConditions({
        ...EMPTY_SITES_FILTERS,
        communes: ['Malakoff (92240)'],
        niveauxHpe: [NiveauHpe.Atteint],
      });

      const result = applySitesFilters(rows, conditions, {
        energyTypesBySiteId: new Map(),
      });

      expect(result.map(({ id }) => id)).toEqual(['a']);
    });

    it('should combine filters with AND and checked values with OR', () => {
      const rows = [
        createRow({ id: 'ecole-fioul', usage: 'ecole' }),
        createRow({ id: 'ecole-gaz', usage: 'ecole' }),
        createRow({ id: 'mairie-fioul', usage: 'mairie' }),
        createRow({ id: 'creche-fioul', usage: 'creche' }),
      ];
      const enrichment = {
        energyTypesBySiteId: new Map([
          ['ecole-fioul', ['fioul']],
          ['ecole-gaz', ['gaz']],
          ['mairie-fioul', ['fioul']],
          ['creche-fioul', ['fioul']],
        ]),
      };

      const ecoleAndFioul = applySitesFilters(
        rows,
        mapFiltersToConditions({
          ...EMPTY_SITES_FILTERS,
          usages: ['ecole'],
          energyTypes: ['fioul'],
        }),
        enrichment,
      );
      const ecoleOrCrecheAndFioul = applySitesFilters(
        rows,
        mapFiltersToConditions({
          ...EMPTY_SITES_FILTERS,
          usages: ['ecole', 'creche'],
          energyTypes: ['fioul'],
        }),
        enrichment,
      );

      expect(ecoleAndFioul.map(({ id }) => id)).toEqual(['ecole-fioul']);
      expect(ecoleOrCrecheAndFioul.map(({ id }) => id)).toEqual([
        'ecole-fioul',
        'creche-fioul',
      ]);
    });

    it('lists only HPE levels present on the perimeter, unset counting as « Non renseignée »', () => {
      const present = niveauxHpeOnPerimeter([
        { niveauHpe: NiveauHpe.Atteint },
        { niveauHpe: null },
      ]);

      expect([...present]).toEqual([NiveauHpe.Atteint, NiveauHpe.NonRenseigne]);
    });
  });
});

describe('SitesFilters surface converters', () => {
  it('parseSurface returns null for empty/invalid and a number otherwise', () => {
    expect(parseSurface('')).toBeNull();
    expect(parseSurface(null)).toBeNull();
    expect(parseSurface('abc')).toBeNull();
    expect(parseSurface('440')).toBe(440);
    expect(parseSurface(5000)).toBe(5000);
  });

  it('stateToFormModel maps numeric surfaces to strings ("" when null)', () => {
    expect(
      stateToFormModel({
        ...EMPTY_SITES_FILTERS,
        surfaceMin: 5000,
        surfaceMax: null,
      }),
    ).toEqual({
      ...EMPTY_SITES_FILTERS_FORM,
      surfaceMin: '5000',
      surfaceMax: '',
    });
  });

  it('formModelToState parses string surfaces back to numbers/null', () => {
    expect(
      formModelToState({
        ...EMPTY_SITES_FILTERS_FORM,
        surfaceMin: '5000',
        surfaceMax: '',
      }),
    ).toEqual({
      ...EMPTY_SITES_FILTERS,
      surfaceMin: 5000,
      surfaceMax: null,
    });
  });

  it('round-trips a full state through the form model', () => {
    const state = {
      ...EMPTY_SITES_FILTERS,
      energyTypes: ['electricite'],
      usages: ['administratif'],
      surfaceMin: 100,
      surfaceMax: 1000,
    };

    expect(formModelToState(stateToFormModel(state))).toEqual(state);
  });
});
