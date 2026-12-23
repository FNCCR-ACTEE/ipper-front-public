import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { FeatureFlagName } from '@domains/feature-flags/feature-flags.models';
import { FeatureFlagsStore } from '@domains/feature-flags/feature-flags.store';

import {
  FilterCondition,
  SortCondition,
  SortDirection,
  StatusFilterRelation,
  TextFilterRelation,
} from '@shared/types/filter-sort.types';

import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { AdressePrincipale, Site } from '@domains/sites/sites.models';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { BatimentListPerSite } from '@domains/batiment/batiment.model';
import {
  SITES_FILTER_LABELS,
  SITES_SURFACE_FILTER_COLUMN,
} from '@features/sites-filters/sites-filters.models';
import { EDIT_MODE_SEARCH_DEBOUNCE_MS, SiteTableStore } from './site-table.store';

describe('SiteTableSignalStore', () => {
  const enabledFlags = signal<FeatureFlagName[]>([]);

  const setup = () => {
    enabledFlags.set([]);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: FeatureFlagsStore,
          useValue: {
            isEnabled: () => (name: FeatureFlagName) => enabledFlags().includes(name),
          },
        },
        {
          provide: OpStore,
          useValue: { selectedOpId: signal('test') },
        },
        {
          provide: AuthenticationStore,
          useValue: {
            connectedUserId: signal(null),
            hasPermissions: signal(true),
          },
        },
        SiteTableStore,
      ],
    });

    const store = TestBed.inject(SiteTableStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('computed: isInlineEditEnabled', () => {
    it('should be false while the backend does not list the flag', () => {
      // GIVEN no enabled flag
      const { store } = setup();

      // WHEN / THEN the feature is off
      expect(store.isInlineEditEnabled()).toBe(false);
    });

    it('should follow the siteTableInlineEdit flag reactively', () => {
      // GIVEN the store
      const { store } = setup();

      // WHEN the admin switches the flag on
      enabledFlags.set(['siteTableInlineEdit']);

      // THEN the feature is on without reload
      expect(store.isInlineEditEnabled()).toBe(true);
    });
  });

  describe('initial state', () => {
    it('should have empty filters', () => {
      const { store } = setup();

      expect(store.filters()).toEqual([]);
    });

    it('should have default sort on Sites ascending', () => {
      const { store } = setup();

      expect(store.sorts()).toEqual([
        {
          id: 'simple',
          category: 'Sites',
          direction: SortDirection.ASC,
          order: 0,
        },
      ]);
    });

    it('should have empty searchQuery', () => {
      const { store } = setup();

      expect(store.searchQuery()).toBe('');
    });

    it('should have empty expandedSites', () => {
      const { store } = setup();

      expect(store.expandedSites().size).toBe(0);
    });

    it('should have filterSortConfig with the table columns', () => {
      const { store } = setup();
      const columnLabels = store.filterSortConfig().columns.map((column) => column.label);

      // Les filtres (énergie, usages…) passent par la barre de filtres, plus par ces colonnes
      expect(columnLabels).toEqual([
        'Vérifié',
        'Sites',
        'Commune',
        'Adresse',
        'Usage',
        'Performance énergétique',
        SITES_SURFACE_FILTER_COLUMN.label,
      ]);
    });
  });

  describe('setSearchQuery', () => {
    it('should update the searchQuery', () => {
      const { store } = setup();

      store.setSearchQuery('mairie');

      expect(store.searchQuery()).toBe('mairie');
    });

    it('should allow clearing the search query', () => {
      const { store } = setup();

      store.setSearchQuery('test');
      store.setSearchQuery('');

      expect(store.searchQuery()).toBe('');
    });
  });

  describe('setFilterConditions', () => {
    it('should update the filters', () => {
      const { store } = setup();

      const filters: FilterCondition[] = [
        {
          id: 'f1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'école',
        },
      ];

      store.setFilterConditions(filters);

      expect(store.filters()).toEqual(filters);
    });

    it('should allow clearing filters', () => {
      const { store } = setup();

      store.setFilterConditions([
        {
          id: 'f1',
          category: 'Sites',
          relation: TextFilterRelation.CONTAINS,
          value: 'test',
        },
      ]);
      store.setFilterConditions([]);

      expect(store.filters()).toEqual([]);
    });
  });

  describe('computed: hasActiveFilters', () => {
    it('should be false with no search query and no filters', () => {
      const { store } = setup();

      expect(store.hasActiveFilters()).toBe(false);
    });

    it('should be true when a search query is set', () => {
      const { store } = setup();

      store.setSearchQuery('mairie');

      expect(store.hasActiveFilters()).toBe(true);
    });

    it('should be true when filter conditions are set', () => {
      const { store } = setup();

      store.setFilterConditions([
        {
          id: 'f1',
          category: SITES_FILTER_LABELS.USAGES,
          relation: StatusFilterRelation.IS_ONE_OF,
          value: ['ecole'],
        },
      ]);

      expect(store.hasActiveFilters()).toBe(true);
    });

    it('should return to false once filters and search are cleared', () => {
      const { store } = setup();

      store.setSearchQuery('test');
      store.setFilterConditions([
        {
          id: 'f1',
          category: SITES_FILTER_LABELS.USAGES,
          relation: StatusFilterRelation.IS_ONE_OF,
          value: ['ecole'],
        },
      ]);
      store.setSearchQuery('');
      store.setFilterConditions([]);

      expect(store.hasActiveFilters()).toBe(false);
    });
  });

  describe('setSortConditions', () => {
    it('should replace the sort conditions', () => {
      const { store } = setup();

      const sorts: SortCondition[] = [
        { id: 'custom', category: 'Surface', direction: SortDirection.DESC, order: 0 },
      ];

      store.setSortConditions(sorts);

      expect(store.sorts()).toEqual(sorts);
    });
  });

  describe('setSorting', () => {
    it('should set a simple sort condition', () => {
      const { store } = setup();

      store.setSorting({ active: 'Commune', direction: SortDirection.DESC });

      expect(store.sorts()).toEqual([
        {
          id: 'simple',
          category: 'Commune',
          direction: SortDirection.DESC,
          order: 0,
        },
      ]);
    });
  });

  describe('deleteSorting', () => {
    it('should reset sorts to the initial condition', () => {
      const { store } = setup();

      store.setSorting({ active: 'Commune', direction: SortDirection.DESC });
      store.deleteSorting();

      expect(store.sorts()).toEqual([
        {
          id: 'simple',
          category: 'Sites',
          direction: SortDirection.ASC,
          order: 0,
        },
      ]);
    });
  });

  describe('selectSite / closeExpandedSite / isSiteExpanded', () => {
    it('should add the site to expandedSites on selectSite', () => {
      const { store } = setup();

      store.selectSite('site-1');

      expect(store.expandedSites().has('site-1')).toBe(true);
    });

    it('should set the selectedSite on selectSite', () => {
      const { store } = setup();

      store.selectSite('site-1');

      expect(store.selectedSite()).toBe('site-1');
    });

    it('should report isSiteExpanded correctly', () => {
      const { store } = setup();

      expect(store.isSiteExpanded('site-1')).toBe(false);

      store.selectSite('site-1');

      expect(store.isSiteExpanded('site-1')).toBe(true);
    });

    it('should allow expanding multiple sites', () => {
      const { store } = setup();

      store.selectSite('site-1');
      store.selectSite('site-2');

      expect(store.expandedSites().size).toBe(2);
      expect(store.isSiteExpanded('site-1')).toBe(true);
      expect(store.isSiteExpanded('site-2')).toBe(true);
    });

    it('should remove the site from expandedSites on closeExpandedSite', () => {
      const { store } = setup();

      store.selectSite('site-1');
      store.selectSite('site-2');
      store.closeExpandedSite('site-1');

      expect(store.isSiteExpanded('site-1')).toBe(false);
      expect(store.isSiteExpanded('site-2')).toBe(true);
    });

    it('should clear selectedSite on closeExpandedSite', () => {
      const { store } = setup();

      store.selectSite('site-1');
      store.closeExpandedSite('site-1');

      expect(store.selectedSite()).toBeUndefined();
    });
  });

  describe('computed: sortValue', () => {
    it('should return the active sort category and direction', () => {
      const { store } = setup();

      expect(store.sortValue()).toEqual({
        active: 'Sites',
        direction: SortDirection.ASC,
      });
    });

    it('should reflect changes after setSorting', () => {
      const { store } = setup();

      store.setSorting({ active: 'Surface', direction: SortDirection.DESC });

      expect(store.sortValue()).toEqual({
        active: 'Surface',
        direction: SortDirection.DESC,
      });
    });

    it('should return null active when sorts are empty', () => {
      const { store } = setup();

      store.setSortConditions([]);

      expect(store.sortValue()).toEqual({
        active: null,
        direction: SortDirection.ASC,
      });
    });
  });

  describe('computed: sortTogglesActive', () => {
    it('should be true with initial simple sort', () => {
      const { store } = setup();

      expect(store.sortTogglesActive()).toBe(true);
    });

    it('should be true when sorts are empty', () => {
      const { store } = setup();

      store.setSortConditions([]);

      expect(store.sortTogglesActive()).toBe(true);
    });

    it('should be false with a custom sort condition', () => {
      const { store } = setup();

      store.setSortConditions([
        { id: 'custom', category: 'Surface', direction: SortDirection.DESC, order: 0 },
      ]);

      expect(store.sortTogglesActive()).toBe(false);
    });

    it('should be false with multiple sort conditions', () => {
      const { store } = setup();

      store.setSortConditions([
        { id: 's1', category: 'Sites', direction: SortDirection.ASC, order: 0 },
        { id: 's2', category: 'Surface', direction: SortDirection.DESC, order: 1 },
      ]);

      expect(store.sortTogglesActive()).toBe(false);
    });
  });

  describe('computed: tableRows', () => {
    const buildSite = (id: string): Site =>
      ({
        id,
        nom: id,
        opId: 'op-1',
        emprise: { type: 'MultiPolygon', coordinates: [] },
        estIncomplet: false,
        estVerifie: true,
        usagePrincipal: 'autres',
        surfaceTotale: 0,
        surfacesManquantes: 0,
        niveauHpe: NiveauHpe.NonRenseigne,
        parcelles: [],
        pdls: [],
        adressePrincipale: null,
        adresseManuelle: null,
        estNonLocalise: false,
        adresseImport: null,
        parcellesImport: null,
      }) as Site;

    const buildBatimentListPerSite = (
      siteId: string,
      batimentIds: string[],
    ): BatimentListPerSite => ({
      id: siteId,
      batiments: batimentIds.map((id) => ({
        id,
        nom: id,
        siteId,
        adressePrincipale: null as unknown as AdressePrincipale,
        adresseManuelle: null,
        adresseImport: null,
        anneeConstruction: 2000,
        estChauffeRefroidi: false,
        occupantPrincipal: '',
        estOccupationTotale: false,
        sirenProprietaire: 0,
        raisonSocialeProprietaire: null,
        raisonSocialeOccupant: null,
        rnbs: [],
        surfacePlancher: 100,
        surfaceChauffee: 0,
        usagePrincipal: 'autres' as never,
      })),
    });

    const setupTableRows = (sites: Site[], batiments: BatimentListPerSite[]) => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: FeatureFlagsStore, useValue: { isEnabled: () => () => false } },
          { provide: OpStore, useValue: { selectedOpId: signal('test') } },
          {
            provide: AuthenticationStore,
            useValue: { connectedUserId: signal(null), hasPermissions: signal(true) },
          },
          {
            provide: SiteStore,
            useValue: {
              isLoading: signal(false),
              isInitialLoading: signal(false),
              entities: signal<Site[]>(sites),
              selectedSiteId: signal(undefined),
              setSelectedSiteId: vi.fn(),
              launchExport: vi.fn(),
            },
          },
          {
            provide: BatimentStore,
            useValue: { batimentsEntities: signal(batiments), loadAllBatiments: vi.fn() },
          },
          {
            provide: PdlsStore,
            useValue: { pdlListEntities: signal([]), typeEnergieEntities: signal([]) },
          },
          SiteTableStore,
        ],
      });
      return TestBed.inject(SiteTableStore);
    };

    it('should return only site rows when no site is expanded', () => {
      const store = setupTableRows([buildSite('site-1'), buildSite('site-2')], []);

      expect(store.tableRows().length).toBe(2);
      expect(store.tableRows().every((r) => !r.isSubRow)).toBe(true);
    });

    it('should include batiment sub-rows when a site is expanded and no search query', () => {
      const store = setupTableRows(
        [buildSite('site-1')],
        [buildBatimentListPerSite('site-1', ['bat-1', 'bat-2'])],
      );

      store.selectSite('site-1');

      const rows = store.tableRows();
      expect(rows.length).toBe(3);
      expect(rows[0].isSubRow).toBe(false);
      expect(rows[1].isSubRow).toBe(true);
      expect(rows[2].isSubRow).toBe(true);
    });

    it('should NOT include batiment sub-rows when a search query is active', () => {
      const store = setupTableRows(
        [buildSite('site-1')],
        [buildBatimentListPerSite('site-1', ['bat-1', 'bat-2'])],
      );

      store.selectSite('site-1');
      store.setSearchQuery('site-1');

      expect(store.tableRows().every((r) => !r.isSubRow)).toBe(true);
    });

    it('should not restore batiment sub-rows after clearing the search query (expandedSites is reset)', () => {
      const store = setupTableRows(
        [buildSite('site-1')],
        [buildBatimentListPerSite('site-1', ['bat-1'])],
      );

      store.selectSite('site-1');
      store.setSearchQuery('site-1');
      store.setSearchQuery('');

      expect(store.tableRows().length).toBe(1);
    });

    describe('edit mode', () => {
      const setupEditMode = () =>
        setupTableRows(
          [buildSite('site-1'), buildSite('site-2')],
          [
            buildBatimentListPerSite('site-1', ['bat-1']),
            buildBatimentListPerSite('site-2', ['bat-2', 'bat-3']),
          ],
        );

      it('should start in lecture mode', () => {
        const store = setupEditMode();

        expect(store.mode()).toBe('lecture');
        expect(store.isEditMode()).toBe(false);
      });

      it('should switch to edition and load all batiments on enterEditMode', () => {
        const store = setupEditMode();

        store.enterEditMode();

        expect(store.isEditMode()).toBe(true);
        expect(TestBed.inject(BatimentStore).loadAllBatiments).toHaveBeenCalledOnce();
      });

      it('should switch back to lecture on exitEditMode', () => {
        const store = setupEditMode();

        store.enterEditMode();
        store.exitEditMode();

        expect(store.mode()).toBe('lecture');
      });

      it('should expand every site with its loaded batiments in edition', () => {
        const store = setupEditMode();

        store.enterEditMode();

        expect(store.tableRows().map((r) => r.id)).toEqual([
          'site-1',
          'bat-1',
          'site-2',
          'bat-2',
          'bat-3',
        ]);
        expect(
          store
            .tableRows()
            .filter((r) => !r.isSubRow)
            .every((r) => r.isExpanded),
        ).toBe(true);
      });

      it('should restore the previously expanded sites on exitEditMode', () => {
        const store = setupEditMode();

        store.selectSite('site-2');
        store.enterEditMode();
        store.exitEditMode();

        expect([...store.expandedSites()]).toEqual(['site-2']);
        expect(store.tableRows().map((r) => r.id)).toEqual([
          'site-1',
          'site-2',
          'bat-2',
          'bat-3',
        ]);
      });

      it('should keep sites expanded when searching in edition', () => {
        vi.useFakeTimers();
        const store = setupEditMode();

        store.selectSite('site-1');
        store.enterEditMode();
        store.setSearchQuery('site-2');
        vi.advanceTimersByTime(EDIT_MODE_SEARCH_DEBOUNCE_MS);

        expect(store.tableRows().map((r) => r.id)).toEqual(['site-2', 'bat-2', 'bat-3']);
        vi.useRealTimers();
      });

      describe('search debounce', () => {
        beforeEach(() => {
          vi.useFakeTimers();
        });

        afterEach(() => {
          vi.useRealTimers();
        });

        const siteIds = (store: ReturnType<typeof setupEditMode>) =>
          store
            .tableRows()
            .filter((r) => !r.isSubRow)
            .map((r) => r.id);

        it('should update the search query immediately but filter only after the debounce', () => {
          const store = setupEditMode();
          store.enterEditMode();

          store.setSearchQuery('site-2');

          expect(store.searchQuery()).toBe('site-2');
          expect(siteIds(store)).toEqual(['site-1', 'site-2']);

          vi.advanceTimersByTime(EDIT_MODE_SEARCH_DEBOUNCE_MS);

          expect(siteIds(store)).toEqual(['site-2']);
        });

        it('should only apply the last query typed within the debounce', () => {
          const store = setupEditMode();
          store.enterEditMode();

          store.setSearchQuery('site-1');
          vi.advanceTimersByTime(EDIT_MODE_SEARCH_DEBOUNCE_MS - 1);
          store.setSearchQuery('site-2');
          vi.advanceTimersByTime(EDIT_MODE_SEARCH_DEBOUNCE_MS - 1);

          expect(siteIds(store)).toEqual(['site-1', 'site-2']);

          vi.advanceTimersByTime(1);

          expect(siteIds(store)).toEqual(['site-2']);
        });

        it('should clear the search immediately and cancel a pending query', () => {
          const store = setupEditMode();
          store.enterEditMode();
          store.setSearchQuery('site-2');
          vi.advanceTimersByTime(EDIT_MODE_SEARCH_DEBOUNCE_MS);

          store.setSearchQuery('site-1');
          store.setSearchQuery('');

          expect(siteIds(store)).toEqual(['site-1', 'site-2']);

          vi.advanceTimersByTime(EDIT_MODE_SEARCH_DEBOUNCE_MS);

          expect(siteIds(store)).toEqual(['site-1', 'site-2']);
        });

        it('should apply a pending query immediately on exitEditMode', () => {
          const store = setupEditMode();
          store.enterEditMode();
          store.setSearchQuery('site-2');

          store.exitEditMode();

          expect(siteIds(store)).toEqual(['site-2']);
        });

        it('should not debounce the search in lecture mode', () => {
          const store = setupEditMode();

          store.setSearchQuery('site-2');

          expect(siteIds(store)).toEqual(['site-2']);
        });
      });

      it('should restore the expanded sites when the search is cleared before exiting', () => {
        const store = setupEditMode();

        store.selectSite('site-1');
        store.enterEditMode();
        store.setSearchQuery('site-2');
        store.setSearchQuery('');
        store.exitEditMode();

        expect(store.isSiteExpanded('site-1')).toBe(true);
      });

      it('should collapse every site when exiting with an active search', () => {
        const store = setupEditMode();

        store.selectSite('site-1');
        store.enterEditMode();
        store.setSearchQuery('site');
        store.exitEditMode();

        expect(store.expandedSites().size).toBe(0);
        expect(store.tableRows().every((r) => !r.isSubRow)).toBe(true);
      });

      it('should ignore selectSite and closeExpandedSite in edition', () => {
        const store = setupEditMode();

        store.selectSite('site-1');
        store.enterEditMode();
        store.selectSite('site-2');
        store.closeExpandedSite('site-1');
        store.exitEditMode();

        expect([...store.expandedSites()]).toEqual(['site-1']);
        expect(TestBed.inject(SiteStore).setSelectedSiteId).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('computed: all sites', () => {
    const buildSite = (id: string, estNonLocalise: boolean): Site =>
      ({
        id,
        nom: id,
        opId: 'op-1',
        emprise: { type: 'MultiPolygon', coordinates: [] },
        estIncomplet: false,
        estVerifie: true,
        usagePrincipal: 'autres',
        surfaceTotale: 0,
        surfacesManquantes: 0,
        niveauHpe: NiveauHpe.NonRenseigne,
        parcelles: [],
        pdls: [],
        adressePrincipale: null,
        adresseManuelle: null,
        estNonLocalise,
        adresseImport: null,
        parcellesImport: null,
      }) as Site;

    it('includes non-localised sites in the table', () => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: FeatureFlagsStore, useValue: { isEnabled: () => () => false } },
          {
            provide: OpStore,
            useValue: { selectedOpId: signal('test') },
          },
          {
            provide: AuthenticationStore,
            useValue: {
              connectedUserId: signal(null),
              hasPermissions: signal(true),
            },
          },
          {
            provide: SiteStore,
            useValue: {
              isLoading: signal(false),
              isInitialLoading: signal(false),
              entities: signal([
                buildSite('located', false),
                buildSite('not-located', true),
              ]),
              selectedSiteId: signal(undefined),
              setSelectedSiteId: vi.fn(),
              launchExport: vi.fn(),
            },
          },
          {
            provide: BatimentStore,
            useValue: { batimentsEntities: signal([]) },
          },
          SiteTableStore,
        ],
      });

      const store = TestBed.inject(SiteTableStore);

      expect(store.tableRows().map((r) => r.id)).toEqual(['located', 'not-located']);
    });
  });
});
