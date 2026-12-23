import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { Site } from '@domains/sites/sites.models';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { Events } from '@ngrx/signals/events';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { EMPTY_SITES_FILTERS } from '@features/sites-filters/sites-filters.models';
import { mapFiltersToConditions } from '@features/sites-filters/sites-filters.utils';
import { SiteTableNotLocatedStore } from './site-table-not-located.store';

describe('SiteTableNotLocatedStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const buildSite = (
    id: string,
    overrides: Partial<
      Pick<
        Site,
        'adressePrincipale' | 'adresseManuelle' | 'estNonLocalise' | 'adresseImport'
      >
    >,
  ): Site =>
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
      estNonLocalise: true,
      adresseImport: null,
      parcellesImport: null,
      ...overrides,
    }) as Site;

  const setupWithSites = (sites: Site[]) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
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
            sitesNotLocated: signal(sites),
            selectedSiteId: signal(undefined),
            setSelectedSiteId: vi.fn(),
            launchExport: vi.fn(),
          },
        },
        {
          provide: BatimentStore,
          useValue: { batimentsEntities: signal([]) },
        },
        { provide: PdlsStore, useValue: { pdlListEntities: signal([]) } },
        SiteTableNotLocatedStore,
      ],
    });

    return TestBed.inject(SiteTableNotLocatedStore);
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('computed: notLocated rows', () => {
    it('maps adresse from import for non-localised sites', () => {
      const store = setupWithSites([
        buildSite('site-partial', {
          estNonLocalise: true,
          adressePrincipale: null,
          adresseImport: {
            label: '2, Rue B',
            codePostal: '69002',
            nomCommune: 'Lyon',
          },
        }),
      ]);

      const row = store.tableRows().find((r) => r.id === 'site-partial');

      expect(row?.adresse).toBe('2, Rue B');
      expect(row?.commune).toBe('Lyon (69002)');
      expect(row?.notLocated).toBe(true);
    });

    it('maps null adresse when import is missing', () => {
      const store = setupWithSites([
        buildSite('site-empty', {
          estNonLocalise: true,
          adressePrincipale: null,
          adresseImport: null,
        }),
      ]);

      const row = store.tableRows().find((r) => r.id === 'site-empty');

      expect(row?.adresse).toBeNull();
      expect(row?.adresseManquante).toBe(true);
      expect(row?.notLocated).toBe(true);
    });

    it('maps the manual address when there is no BAN address', () => {
      const store = setupWithSites([
        buildSite('site-manuel', {
          estNonLocalise: true,
          adressePrincipale: null,
          adresseManuelle: '1 chemin manuel 06300 Nice',
          adresseImport: {
            label: '2, Rue B',
            codePostal: '69002',
            nomCommune: 'Lyon',
          },
        }),
      ]);

      const row = store.tableRows().find((r) => r.id === 'site-manuel');

      expect(row?.adresse).toBe('1 chemin manuel 06300 Nice');
      expect(row?.commune).toBeNull();
      expect(row?.adresseManquante).toBe(false);
    });
  });

  describe('filters', () => {
    it('should expose the filtered sites and flag the applied filters', () => {
      const store = setupWithSites([
        buildSite('ecole', { usagePrincipal: 'ecole' } as Partial<Site>),
        buildSite('autre', {}),
      ]);
      expect(store.filteredSiteIds()).toEqual(['ecole', 'autre']);
      expect(store.hasActiveFilters()).toBe(false);

      store.setFilterConditions(
        mapFiltersToConditions({ ...EMPTY_SITES_FILTERS, usages: ['autres'] }),
      );

      expect(store.filteredSiteIds()).toEqual(['autre']);
      expect(store.hasActiveFilters()).toBe(true);
    });

    it('should flag a search as an applied filter', () => {
      const store = setupWithSites([buildSite('site-1', {})]);

      store.setSearchQuery('site');

      expect(store.hasActiveFilters()).toBe(true);
    });
  });

  describe('search analytics', () => {
    it('should track search_no_result for the sites module', async () => {
      const store = setupWithSites([buildSite('site-1', {})]);
      const tracked: AnalyticsEventPayload[] = [];
      const subscription = TestBed.inject(Events)
        .on(analyticsEvents.track)
        .subscribe(({ payload }) => tracked.push(payload));

      store.setSearchQuery('introuvable');
      await vi.advanceTimersByTimeAsync(600);

      expect(tracked).toEqual([{ event: 'search_no_result', module: 'sitesBatiments' }]);
      subscription.unsubscribe();
    });
  });
});
