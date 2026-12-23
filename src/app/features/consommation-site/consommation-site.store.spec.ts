import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ConsommationsSiteApiService } from '@domains/consommations-site/consommations-site-api.service';
import { ConsommationsSiteStore } from '@domains/consommations-site/consommations-site.store';
import { OpStore } from '@domains/op/op.store';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { ConsommationSiteStore } from './consommation-site.store';
import { SITE_CHART_EMPTY_STATE } from './consommation-site.utils';

const SITE_ID = 'site-1';

const pdl = (id: string, typeEnergie: string) => ({
  id,
  typeEnergie,
  unit: typeEnergie === 'eau' ? 'm3' : 'kwh',
  pdlIdentifier: id,
  distribution: { items: [{ siteId: SITE_ID, percentage: 100, batiments: [] }] },
});

describe('ConsommationSiteStore', () => {
  let httpTesting: HttpTestingController;
  let store: InstanceType<typeof ConsommationSiteStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ConsommationsSiteApiService,
        ConsommationsSiteStore,
        ConsommationSiteStore,
        {
          provide: SiteStore,
          useValue: {
            selectedSiteId: signal(SITE_ID),
            selectedSite: signal({ id: SITE_ID, nom: 'Mairie' }),
          },
        },
        {
          provide: PdlsStore,
          useValue: {
            pdlListEntities: signal([pdl('elec-1', 'electricite'), pdl('eau-1', 'eau')]),
            pdlListIsLoading: signal(false),
            typeEnergieEntities: signal([
              {
                code: 'electricite',
                label: 'Électricité',
                typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
                units: [],
              },
              {
                code: 'eau',
                label: 'Eau',
                typeReseau: TYPE_DISTRIBUTION.EAU,
                units: [],
              },
            ]),
          },
        },
        { provide: AuthenticationStore, useValue: { hasPermissions: () => true } },
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ConsommationSiteStore);
    TestBed.tick();
  });

  afterEach(() => httpTesting.verify());

  const energyRequest = () =>
    httpTesting.expectOne((request) =>
      request.url.endsWith(`/sites/${SITE_ID}/consommations`),
    );
  const waterRequest = () =>
    httpTesting.expectOne((request) =>
      request.url.endsWith(`/sites/${SITE_ID}/consommations-eau`),
    );
  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  };
  const electricity = (mensuelles: unknown[]) => ({
    items: [{ pdlId: 'elec-1', mensuelles, annuelles: [] }],
    total: 1,
  });

  it('should show the energy chart without waiting for the water request', async () => {
    const pendingWater = waterRequest();
    energyRequest().flush(electricity([{ annee: 2025, mois: 1, quantite: 12 }]));
    await settle();

    expect(store.chartLoading()).toBe(false);
    expect(store.chartEmptyState()).toBeNull();

    store.selectTab('eau');
    expect(store.chartLoading()).toBe(true);
    pendingWater.flush({ items: [], total: 0 });
  });

  it('should keep the chart when the only consumption entered is a zero', async () => {
    waterRequest().flush({ items: [], total: 0 });
    energyRequest().flush(electricity([{ annee: 2025, mois: 1, quantite: 0 }]));
    await settle();

    expect(store.chartEmptyState()).toBeNull();
  });

  it('should show the empty state when no consumption was entered', async () => {
    waterRequest().flush({ items: [], total: 0 });
    energyRequest().flush(electricity([]));
    await settle();

    expect(store.chartLoadFailed()).toBe(false);
    expect(store.chartEmptyState()).toBe(SITE_CHART_EMPTY_STATE.CONSOMMATION);
  });

  it('should expose the annual volumes of the water tab', async () => {
    energyRequest().flush(electricity([]));
    waterRequest().flush({
      items: [
        {
          pdlId: 'eau-1',
          annees: [
            { annee: 2024, volume: 120 },
            { annee: 2025, volume: null },
          ],
        },
      ],
      total: 1,
    });
    await settle();
    store.selectTab('eau');

    expect(store.waterAnnualVolumes()).toEqual([
      { annee: 2024, volume: 120 },
      { annee: 2025, volume: null },
    ]);
    expect(store.chartEmptyState()).toBeNull();
  });

  it('should report a failed water request on the water tab only', async () => {
    energyRequest().flush(electricity([]));
    waterRequest().flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(store.chartLoadFailed()).toBe(false);
    store.selectTab('eau');
    expect(store.chartLoadFailed()).toBe(true);
  });

  it('should report a failed energy request', async () => {
    waterRequest().flush({ items: [], total: 0 });
    energyRequest().flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(store.chartLoadFailed()).toBe(true);
  });
});
