import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SiteStore } from '@domains/sites/sites.store';
import {
  SITES_CARTO_VIEW_FILTERS_ENTITY,
  SITES_VIEW_FILTERS_ENTITY,
  ViewFilters,
} from '@domains/view-filters/view-filters.model';
import { ViewFiltersStore } from '@domains/view-filters/view-filters.store';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { SiteTableNotLocatedStore } from '@features/site-table-not-located/site-table-not-located.store';
import { SiteHeaderStore } from './site-header.store';

const view = (id: string, entity: string, isHidden = false): ViewFilters => ({
  isHidden,
  position: 0,
  id,
  name: `Vue ${id}`,
  icon: 'tag',
  opId: 'op-1',
  filters: { entity, filters: [], sort: [] },
});

describe('SiteHeaderStore', () => {
  const setup = () => {
    const views = signal<ViewFilters[]>([]);
    const sites = signal([{ id: 's1' }, { id: 's2' }, { id: 's3' }]);
    const sitesNotLocated = signal([{ id: 's3' }]);
    const siteTableStore = {
      countSitesMatchingFilters: vi.fn(() => 2),
      inventoryLength: signal(3),
    };
    const siteTableNotLocatedStore = {};

    TestBed.configureTestingModule({
      providers: [
        SiteHeaderStore,
        {
          provide: ViewFiltersStore,
          useValue: { entities: computed(() => views()), isLoading: signal(false) },
        },
        {
          provide: SiteStore,
          useValue: { entities: sites, sitesNotLocated, isLoading: signal(false) },
        },
        { provide: SiteTableStore, useValue: siteTableStore },
        { provide: SiteTableNotLocatedStore, useValue: siteTableNotLocatedStore },
      ],
    });

    return {
      store: TestBed.inject(SiteHeaderStore),
      views,
      sitesNotLocated,
      siteTableStore,
      siteTableNotLocatedStore,
    };
  };

  it('should expose both tables', () => {
    const { store, siteTableStore, siteTableNotLocatedStore } = setup();

    expect(store.tableStores.located).toBe(siteTableStore);
    expect(store.tableStores.notLocated).toBe(siteTableNotLocatedStore);
  });

  it('should expose the inventory length of the sites table', () => {
    const { store, siteTableStore } = setup();

    expect(store.inventoryLength()).toBe(3);

    siteTableStore.inventoryLength.set(0);

    expect(store.inventoryLength()).toBe(0);
  });

  it('should keep only the views of the sites table', () => {
    const { store, views } = setup();

    views.set([
      view('v1', SITES_VIEW_FILTERS_ENTITY),
      view('v2', SITES_CARTO_VIEW_FILTERS_ENTITY),
    ]);

    expect(store.sitesViewFilters().map(({ id }) => id)).toEqual(['v1']);
  });

  describe('filterList', () => {
    it('should list « Tous mes sites », « Sites non localisés » then the views, with counts', () => {
      const { store, views } = setup();
      views.set([view('v1', SITES_VIEW_FILTERS_ENTITY)]);

      expect(
        store.filterList().map(({ value, label, count }) => ({ value, label, count })),
      ).toEqual([
        { value: 'all', label: 'Tous mes sites', count: 3 },
        { value: 'not-located', label: 'Sites non localisés', count: 1 },
        { value: 'v1', label: 'Vue v1', count: 2 },
      ]);
    });

    it('should hide « Sites non localisés » when every site is located', () => {
      const { store, sitesNotLocated } = setup();

      sitesNotLocated.set([]);

      expect(store.filterList().map(({ value }) => value)).toEqual(['all']);
    });

    it('should keep the order of the views and leave out the hidden ones', () => {
      const { store, views } = setup();
      views.set([
        view('v2', SITES_VIEW_FILTERS_ENTITY),
        view('v3', SITES_VIEW_FILTERS_ENTITY, true),
        view('v1', SITES_VIEW_FILTERS_ENTITY),
      ]);

      expect(store.filterList().map(({ value }) => value)).toEqual([
        'all',
        'not-located',
        'v2',
        'v1',
      ]);
      expect(store.sitesViewFilters().map(({ id }) => id)).toEqual(['v2', 'v3', 'v1']);
    });
  });
});
