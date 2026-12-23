import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SiteStore } from '@domains/sites/sites.store';
import type {
  Batiment,
  BatimentListPerSite,
  BatimentListPerSiteMap,
} from '@domains/batiment/batiment.model';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import type { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import type { SiteTableRow } from '@features/site-table/site-table.model';
import { SiteTableStore } from '@features/site-table/site-table.store';
import {
  BATIMENTS_LOADING_MIN_DISPLAY_MS,
  SAVE_STATE_TICK_MS,
  SiteTableEditStore,
} from './site-table-edit.store';

describe('SiteTableEditStore', () => {
  const setup = () => {
    const mocks = {
      isAllBatimentsLoading: signal(false),
      batimentUpdateIsPending: signal(false),
      siteUpdateIsPending: signal(false),
      siteVerifierIsPending: signal(false),
      allBatimentsError: signal<Error | undefined>(undefined),
      batimentsEntities: signal<BatimentListPerSite[]>([]),
      batimentsEntityMap: signal<BatimentListPerSiteMap>({}),
      tableRows: signal<SiteTableRow[]>([]),
      isEditMode: signal(false),
      pdlListEntities: signal<PointDeLivraison[]>([]),
    };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: BatimentStore,
          useValue: {
            isAllBatimentsLoading: mocks.isAllBatimentsLoading,
            allBatimentsError: mocks.allBatimentsError,
            batimentsEntities: mocks.batimentsEntities,
            batimentsEntityMap: mocks.batimentsEntityMap,
            updateIsPending: mocks.batimentUpdateIsPending,
          },
        },
        {
          provide: SiteStore,
          useValue: {
            updateIsPending: mocks.siteUpdateIsPending,
            verifierIsPending: mocks.siteVerifierIsPending,
            entityMap: signal({}),
          },
        },
        {
          provide: AdressesApiService,
          useValue: { getAdresseSuggestions: vi.fn().mockResolvedValue([]) },
        },
        {
          provide: PdlsStore,
          useValue: { pdlListEntities: mocks.pdlListEntities },
        },
        {
          provide: SiteTableStore,
          useValue: { tableRows: mocks.tableRows, isEditMode: mocks.isEditMode },
        },
        SiteTableEditStore,
      ],
    });

    return { store: TestBed.inject(SiteTableEditStore), mocks };
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isSaving', () => {
    it('should be true while a batiment or site update is pending', () => {
      const { store, mocks } = setup();

      expect(store.isSaving()).toBe(false);

      mocks.batimentUpdateIsPending.set(true);
      expect(store.isSaving()).toBe(true);

      mocks.batimentUpdateIsPending.set(false);
      mocks.siteUpdateIsPending.set(true);
      expect(store.isSaving()).toBe(true);
    });

    it('should be true while a site verification is pending', () => {
      const { store, mocks } = setup();

      mocks.siteVerifierIsPending.set(true);

      expect(store.isSaving()).toBe(true);
    });
  });

  describe('lastSavedAt', () => {
    it('should be null before any save', () => {
      const { store } = setup();

      expect(store.lastSavedAt()).toBeNull();
    });

    it('should be set by markSaved and cleared by reset', () => {
      const { store } = setup();

      store.markSaved();
      expect(store.lastSavedAt()).toBeInstanceOf(Date);

      store.reset();
      expect(store.lastSavedAt()).toBeNull();
    });
  });

  describe('minutesSinceLastSave', () => {
    it('should be null before any save', () => {
      const { store } = setup();

      expect(store.minutesSinceLastSave()).toBeNull();
    });

    it('should increase every tick after a save', () => {
      vi.useFakeTimers();
      const { store } = setup();

      store.markSaved();
      TestBed.tick();

      expect(store.minutesSinceLastSave()).toBe(0);

      vi.advanceTimersByTime(SAVE_STATE_TICK_MS);
      expect(store.minutesSinceLastSave()).toBe(0);

      vi.advanceTimersByTime(SAVE_STATE_TICK_MS);
      expect(store.minutesSinceLastSave()).toBe(1);

      vi.advanceTimersByTime(4 * SAVE_STATE_TICK_MS);
      expect(store.minutesSinceLastSave()).toBe(3);
    });

    it('should stop ticking after reset', () => {
      vi.useFakeTimers();
      const { store } = setup();

      store.markSaved();
      TestBed.tick();
      store.reset();
      TestBed.tick();
      const now = store.now();

      vi.advanceTimersByTime(2 * SAVE_STATE_TICK_MS);

      expect(store.now()).toBe(now);
    });
  });

  describe('isBatimentsLoading', () => {
    it('should follow the initial loading of all batiments', () => {
      vi.useFakeTimers();
      const { store, mocks } = setup();
      TestBed.tick();
      expect(store.isBatimentsLoading()).toBe(false);

      mocks.isAllBatimentsLoading.set(true);
      TestBed.tick();

      expect(store.isBatimentsLoading()).toBe(true);
    });

    it('should stay displayed at least the minimum duration after a fast load', () => {
      vi.useFakeTimers();
      const { store, mocks } = setup();
      mocks.isAllBatimentsLoading.set(true);
      TestBed.tick();

      vi.advanceTimersByTime(100);
      mocks.isAllBatimentsLoading.set(false);
      TestBed.tick();
      expect(store.isBatimentsLoading()).toBe(true);

      vi.advanceTimersByTime(BATIMENTS_LOADING_MIN_DISPLAY_MS - 101);
      expect(store.isBatimentsLoading()).toBe(true);

      vi.advanceTimersByTime(1);
      expect(store.isBatimentsLoading()).toBe(false);
    });

    it('should hide immediately after a load longer than the minimum duration', () => {
      vi.useFakeTimers();
      const { store, mocks } = setup();
      mocks.isAllBatimentsLoading.set(true);
      TestBed.tick();

      vi.advanceTimersByTime(BATIMENTS_LOADING_MIN_DISPLAY_MS + 200);
      mocks.isAllBatimentsLoading.set(false);
      TestBed.tick();

      expect(store.isBatimentsLoading()).toBe(false);
    });

    it('should keep displaying when a new load starts before the minimum duration', () => {
      vi.useFakeTimers();
      const { store, mocks } = setup();
      mocks.isAllBatimentsLoading.set(true);
      TestBed.tick();
      mocks.isAllBatimentsLoading.set(false);
      TestBed.tick();

      mocks.isAllBatimentsLoading.set(true);
      TestBed.tick();
      vi.advanceTimersByTime(BATIMENTS_LOADING_MIN_DISPLAY_MS);

      expect(store.isBatimentsLoading()).toBe(true);
    });

    it('should not be cleared by a reset of the edit state', () => {
      vi.useFakeTimers();
      const { store, mocks } = setup();
      mocks.isAllBatimentsLoading.set(true);
      TestBed.tick();

      store.reset();

      expect(store.isBatimentsLoading()).toBe(true);
    });
  });

  describe('showBanner', () => {
    it('should show the banner only in edition', () => {
      const { store, mocks } = setup();

      expect(store.showBanner()).toBe(false);

      mocks.isEditMode.set(true);
      expect(store.showBanner()).toBe(true);
    });
  });

  describe('showEditTable', () => {
    it('should not show the edit table in lecture', () => {
      const { store } = setup();

      expect(store.showEditTable()).toBe(false);
    });

    it('should wait for the batiments before showing the edit table', () => {
      const { store, mocks } = setup();
      mocks.isAllBatimentsLoading.set(true);

      mocks.isEditMode.set(true);
      expect(store.showEditTable()).toBe(false);

      mocks.isAllBatimentsLoading.set(false);
      expect(store.showEditTable()).toBe(true);
    });

    it('should not show the edit table when the batiments failed to load', () => {
      const { store, mocks } = setup();

      mocks.isEditMode.set(true);
      mocks.allBatimentsError.set(new Error('boom'));

      expect(store.showEditTable()).toBe(false);
    });
  });

  describe('focusRequest', () => {
    it('should store and consume a focus request', () => {
      const { store } = setup();
      const cellKey = { rowId: 'bat-1', field: 'nom' as const };

      store.requestFocus(cellKey);

      expect(store.focusRequest()).toEqual(cellKey);

      store.consumeFocusRequest();

      expect(store.focusRequest()).toBeNull();
    });
  });

  describe('batimentsEntityMap', () => {
    it('should re-expose the domain entity map', () => {
      const { store, mocks } = setup();
      const entityMap: BatimentListPerSiteMap = {
        'site-1': { id: 'site-1', batiments: [] },
      };

      mocks.batimentsEntityMap.set(entityMap);

      expect(store.batimentsEntityMap()).toBe(entityMap);
    });
  });

  const buildRow = (id: string, isSubRow: boolean): SiteTableRow => ({
    op: 'op-1',
    id,
    nom: id,
    commune: null,
    adresse: null,
    adresseManquante: false,
    notLocated: false,
    usage: null,
    niveauHpe: NiveauHpe.NonRenseigne,
    surface: 0,
    consommation: null,
    isExpanded: true,
    isSubRow,
  });

  describe('editRows', () => {
    it('should enrich the table rows with the loaded batiments', () => {
      const { store, mocks } = setup();
      mocks.tableRows.set([buildRow('site-1', false), buildRow('bat-1', true)]);

      expect(store.editRows()[1].anneeConstruction).toBeNull();

      mocks.batimentsEntities.set([
        {
          id: 'site-1',
          batiments: [{ id: 'bat-1', anneeConstruction: 1984 } as Batiment],
        },
      ]);

      expect(store.editRows().map((row) => row.id)).toEqual(['site-1', 'bat-1']);
      expect(store.editRows()[1].anneeConstruction).toBe(1984);
    });

    it('should expose the all-batiments load error', () => {
      const { store, mocks } = setup();
      const error = new Error('boom');

      mocks.allBatimentsError.set(error);

      expect(store.batimentsLoadError()).toBe(error);
    });

    it('should expose the all-batiments loading without minimum display', () => {
      const { store, mocks } = setup();

      mocks.isAllBatimentsLoading.set(true);
      expect(store.isAllBatimentsLoading()).toBe(true);

      mocks.isAllBatimentsLoading.set(false);
      expect(store.isAllBatimentsLoading()).toBe(false);
    });
  });

  describe('site selection', () => {
    const buildPdl = (id: string, siteIds: string[]): PointDeLivraison =>
      ({
        id,
        distribution: {
          items: siteIds.map((siteId) => ({
            siteId,
            siteName: siteId,
            percentage: null,
            batiments: [],
          })),
        },
      }) as unknown as PointDeLivraison;

    const setupWithRows = () => {
      const { store, mocks } = setup();
      mocks.tableRows.set([
        buildRow('site-1', false),
        buildRow('bat-1', true),
        buildRow('site-2', false),
      ]);
      return { store, mocks };
    };

    it('should toggle a site in and out of the selection', () => {
      const { store } = setupWithRows();

      store.toggleSiteSelection('site-1');
      store.toggleSiteSelection('site-2');
      expect([...store.selectedSiteIdSet()]).toEqual(['site-1', 'site-2']);
      expect(store.selectedSitesCount()).toBe(2);

      store.toggleSiteSelection('site-1');
      expect([...store.selectedSiteIdSet()]).toEqual(['site-2']);
    });

    it('should ignore selected sites that are no longer displayed', () => {
      const { store, mocks } = setupWithRows();
      store.toggleSiteSelection('site-1');
      store.toggleSiteSelection('site-2');

      mocks.tableRows.set([buildRow('site-2', false)]);

      expect([...store.selectedSiteIdSet()]).toEqual(['site-2']);
      expect(store.selectedSitesCount()).toBe(1);
    });

    it('should tell whether a selected site has a PDL attached', () => {
      const { store, mocks } = setupWithRows();
      mocks.pdlListEntities.set([buildPdl('pdl-1', ['site-2', 'site-3'])]);

      store.toggleSiteSelection('site-1');
      expect(store.selectedSitesHavePdl()).toBe(false);

      store.toggleSiteSelection('site-2');
      expect(store.selectedSitesHavePdl()).toBe(true);
    });

    it('should keep the same selection reference when the rows change without affecting it', () => {
      const { store, mocks } = setupWithRows();
      store.toggleSiteSelection('site-1');
      const selection = store.selectedSiteIdSet();

      mocks.tableRows.set([buildRow('site-1', false), buildRow('site-3', false)]);

      expect(store.selectedSiteIdSet()).toBe(selection);
    });

    it('should be emptied by clearSelection and by reset', () => {
      const { store } = setupWithRows();

      store.toggleSiteSelection('site-1');
      store.clearSelection();
      expect(store.selectedSitesCount()).toBe(0);

      store.toggleSiteSelection('site-2');
      store.reset();
      expect(store.selectedSitesCount()).toBe(0);
    });
  });
});
