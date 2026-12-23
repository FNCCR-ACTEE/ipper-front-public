import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ResourceStatus, signal, WritableSignal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { AdressePrincipale } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import { Usage } from '@shared/tools/usages.utils';
import { Events } from '@ngrx/signals/events';
import { MultiPolygon } from 'geojson';
import { NEVER, of, Subject } from 'rxjs';

import { BatimentApiService } from './batiment.api';
import { batimentEvents } from './batiment.events';
import { BatimentStore } from './batiment.store';
import {
  Batiment,
  BatimentListPerSite,
  BatimentResponse,
  UpdateBatimentValues,
} from './batiment.model';

interface BatimentsPayload {
  total: number;
  items: Batiment[];
}

interface MockResource<T> {
  isLoading: WritableSignal<boolean>;
  status: WritableSignal<ResourceStatus>;
  error: WritableSignal<unknown>;
  value: Pick<WritableSignal<T | undefined>, 'set'> & (() => T | undefined);
  hasValue: () => boolean;
  reload: Mock;
}

const createMockResource = <T>(): MockResource<T> => {
  const error = signal<unknown>(undefined);
  const rawValue = signal<T | undefined>(undefined);
  const value = Object.assign(
    (): T | undefined => {
      if (error() !== undefined) {
        throw new Error('Resource is currently in an error state');
      }
      return rawValue();
    },
    { set: (next: T | undefined) => rawValue.set(next) },
  );
  return {
    isLoading: signal(false),
    status: signal<ResourceStatus>('idle'),
    error,
    value,
    hasValue: () => error() === undefined && rawValue() !== undefined,
    reload: vi.fn(),
  };
};

describe('BatimentStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const bat1Props: Batiment = {
    id: 'bat-1',
    siteId: 'site-1',
    nom: 'Batiment 1',
    anneeConstruction: 2020,
    estChauffeRefroidi: true,
    occupantPrincipal: 'Mairie',
    estOccupationTotale: true,
    sirenProprietaire: 0,
    raisonSocialeProprietaire: null,
    raisonSocialeOccupant: null,
    rnbs: [],
    surfacePlancher: 500,
    surfaceChauffee: 400,
    usagePrincipal: 'mairie' as Usage,
    adressePrincipale: { cleInteropBan: '123' } as AdressePrincipale,
    adresseManuelle: null,
    adresseImport: null,
  };

  const bat2Props: Batiment = {
    id: 'bat-2',
    siteId: 'site-1',
    nom: 'Batiment 2',
    anneeConstruction: 2018,
    estChauffeRefroidi: false,
    occupantPrincipal: 'Service technique',
    estOccupationTotale: false,
    sirenProprietaire: 0,
    raisonSocialeProprietaire: null,
    raisonSocialeOccupant: null,
    rnbs: [],
    surfacePlancher: 300,
    surfaceChauffee: 0,
    usagePrincipal: 'administratif' as Usage,
    adressePrincipale: { cleInteropBan: '456' } as AdressePrincipale,
    adresseManuelle: null,
    adresseImport: null,
  };

  const mockBatimentListPerSite: BatimentListPerSite = {
    id: 'site-1',
    batiments: [bat1Props, bat2Props],
  };

  const site2List: BatimentListPerSite = {
    id: 'site-2',
    batiments: [{ ...bat2Props, id: 'bat-3', siteId: 'site-2' }],
  };

  const updatePayload: UpdateBatimentValues = {
    id: 'bat-1',
    nom: 'Batiment Renamed',
    usagePrincipal: 'mairie' as Usage,
    anneeConstruction: 2021,
    proprietaire: 'Commune',
    sirenOccupant: '123456789',
    estOccupationTotale: true,
    surfacePlancher: 600,
    estChauffeRefroidi: false,
    adressePrincipale: 'test',
  };

  const emprise: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    ],
  };

  const updatedBat1 = {
    ...bat1Props,
    nom: 'Batiment Renamed',
    surfacePlancher: 600,
  } as BatimentResponse;

  const patchUrl = ApiBaseService.buildApiUrl('batiments/bat-1');

  let mockSiteResource: MockResource<BatimentListPerSite>;
  let mockAllResource: MockResource<BatimentListPerSite[]>;
  let siteParams: () => string | undefined;
  let allParams: () => string | undefined;
  let mockGetBatiments$: Mock;
  let selectedSiteId: WritableSignal<string | undefined>;
  let selectedOpId: WritableSignal<string | null>;

  const setup = () => {
    mockSiteResource = createMockResource();
    mockAllResource = createMockResource();
    selectedSiteId = signal<string | undefined>(undefined);
    selectedOpId = signal<string | null>(null);

    mockGetBatiments$ = vi
      .fn()
      .mockImplementation((siteId: string) =>
        of(
          siteId === 'site-1'
            ? { total: 1, items: [bat1Props] }
            : { total: 0, items: [] },
        ),
      );

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null) },
        },
        { provide: SiteStore, useValue: { selectedSiteId } },
        { provide: OpStore, useValue: { selectedOpId } },
        {
          provide: BatimentApiService,
          useValue: {
            createSiteBatimentsResource: (params: () => string | undefined) => {
              siteParams = params;
              return mockSiteResource;
            },
            createAllBatimentsResource: (params: () => string | undefined) => {
              allParams = params;
              return mockAllResource;
            },
            getBatiments$: mockGetBatiments$,
            updateBatiment: (
              payload: Partial<UpdateBatimentValues> & {
                id: string;
              },
            ) => ({
              url: ApiBaseService.buildApiUrl(`batiments/${payload.id}`),
              method: 'PATCH',
              body: payload,
            }),
          },
        },
      ],
    });

    const store = TestBed.inject(BatimentStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have isLoading set to false', () => {
      const { store } = setup();

      expect(store.isLoading()).toBe(false);
    });

    it('should have selectedBatimentId set to null', () => {
      const { store } = setup();

      expect(store.selectedBatimentId()).toBeNull();
    });

    it('should have empty batiments entities', () => {
      const { store } = setup();

      expect(store.batimentsEntities()).toEqual([]);
    });

    it('should have an empty batiments entity map', () => {
      const { store } = setup();

      expect(store.batimentsEntityMap()).toEqual({});
    });
  });

  describe('setSelectedbatiment', () => {
    it('should update selectedBatimentId', () => {
      const { store } = setup();

      store.setSelectedbatiment('bat-1');

      expect(store.selectedBatimentId()).toBe('bat-1');
    });

    it('should allow clearing the selection', () => {
      const { store } = setup();

      store.setSelectedbatiment('bat-1');
      store.setSelectedbatiment(null);

      expect(store.selectedBatimentId()).toBeNull();
    });
  });

  describe('resources wiring', () => {
    it('should drive the site resource with the selected site', () => {
      setup();

      expect(siteParams()).toBeUndefined();

      selectedSiteId.set('site-1');

      expect(siteParams()).toBe('site-1');
    });

    it('should expose isLoading and error from the site resource', () => {
      const { store } = setup();
      const error = new Error('boom');

      mockSiteResource.isLoading.set(true);
      mockSiteResource.error.set(error);

      expect(store.isLoading()).toBe(true);
      expect(store.error()).toBe(error);
    });

    it('should report the loading of all batiments, initial or reload', () => {
      const { store } = setup();

      mockAllResource.isLoading.set(true);

      expect(store.isAllBatimentsLoading()).toBe(true);
    });

    it('should expose the error of the all-batiments resource', () => {
      const { store } = setup();
      const error = new Error('boom');

      mockAllResource.status.set('error');
      mockAllResource.error.set(error);

      expect(store.allBatimentsError()).toBe(error);
    });

    it('should not report the previous error while all batiments reload', () => {
      const { store } = setup();

      mockAllResource.status.set('reloading');
      mockAllResource.error.set(new Error('boom'));

      expect(store.allBatimentsError()).toBeUndefined();
    });

    it('should reload the site resource', () => {
      const { store } = setup();

      store.reload();

      expect(mockSiteResource.reload).toHaveBeenCalledOnce();
    });
  });

  describe('batimentsEntityMap', () => {
    it('should store the selected site batiments when the site resource emits', () => {
      const { store } = setup();

      mockSiteResource.value.set(mockBatimentListPerSite);

      expect(store.batimentsEntities()).toEqual([mockBatimentListPerSite]);
      expect(store.batimentsEntityMap()['site-1']).toEqual(mockBatimentListPerSite);
    });

    it('should keep previously loaded sites when another site is loaded', () => {
      const { store } = setup();

      mockSiteResource.value.set(mockBatimentListPerSite);
      expect(store.batimentsEntities()).toHaveLength(1);

      mockSiteResource.value.set(site2List);

      expect(store.batimentsEntityMap()['site-1']).toEqual(mockBatimentListPerSite);
      expect(store.batimentsEntityMap()['site-2']).toEqual(site2List);
    });

    it('should keep sites written by patchState when a resource emits afterwards', async () => {
      const { store } = setup();
      await store.loadBatimentsForSites(['site-2']);

      mockSiteResource.value.set(mockBatimentListPerSite);

      expect(store.batimentsEntityMap()['site-2']?.batiments).toEqual([]);
      expect(store.batimentsEntityMap()['site-1']).toEqual(mockBatimentListPerSite);
    });

    it('should replace a site list entirely when its resource emits again', () => {
      const { store } = setup();
      const refreshed: BatimentListPerSite = { id: 'site-1', batiments: [bat1Props] };

      mockSiteResource.value.set(mockBatimentListPerSite);
      mockSiteResource.value.set(refreshed);

      expect(store.batimentsEntityMap()['site-1']).toEqual(refreshed);
    });

    it('should upsert one entity per site when the all-batiments resource emits', () => {
      const { store } = setup();

      mockAllResource.value.set([mockBatimentListPerSite, site2List]);

      expect(store.batimentsEntities()).toEqual([mockBatimentListPerSite, site2List]);
    });

    it('should merge all batiments over a loaded site, keeping emprises and dropping missing batiments', () => {
      const { store } = setup();
      mockSiteResource.value.set({
        id: 'site-1',
        batiments: [{ ...bat1Props, emprise }, bat2Props],
      });

      mockAllResource.value.set([
        { id: 'site-1', batiments: [{ ...bat1Props, nom: 'Depuis le bulk' }] },
      ]);

      expect(store.batimentsEntityMap()['site-1'].batiments).toEqual([
        { ...bat1Props, nom: 'Depuis le bulk', emprise },
      ]);
    });

    it('should apply both resources when they emit before the entity map is read', () => {
      const { store } = setup();

      mockSiteResource.value.set({
        id: 'site-1',
        batiments: [{ ...bat1Props, emprise }],
      });
      mockAllResource.value.set([
        { id: 'site-1', batiments: [{ ...bat1Props, nom: 'Depuis le bulk' }] },
        site2List,
      ]);

      expect(store.batimentsEntityMap()['site-1'].batiments).toEqual([
        { ...bat1Props, nom: 'Depuis le bulk', emprise },
      ]);
      expect(store.batimentsEntityMap()['site-2']).toEqual(site2List);
    });

    it('should keep the loaded entities when the all-batiments resource fails', () => {
      const { store } = setup();
      mockSiteResource.value.set(mockBatimentListPerSite);

      mockAllResource.error.set(new Error('boom'));

      expect(store.batimentsEntityMap()).toEqual({ 'site-1': mockBatimentListPerSite });
    });

    it('should keep the loaded entities when the selected site resource fails', () => {
      const { store } = setup();
      mockAllResource.value.set([mockBatimentListPerSite, site2List]);

      mockSiteResource.error.set(new Error('boom'));

      expect(store.batimentsEntityMap()['site-2']).toEqual(site2List);
    });

    it('should keep the entities while the all-batiments resource is reloading', () => {
      const { store } = setup();
      mockAllResource.value.set([mockBatimentListPerSite]);

      mockAllResource.isLoading.set(true);

      expect(store.batimentsEntityMap()['site-1']).toEqual(mockBatimentListPerSite);
    });
  });

  describe('loadBatimentsForSites', () => {
    it('should fetch and upsert batiments for sites not yet in the entity map', async () => {
      const { store } = setup();

      await store.loadBatimentsForSites(['site-1', 'site-2']);

      expect(store.batimentsEntityMap()['site-1']?.batiments).toEqual([bat1Props]);
      expect(store.batimentsEntityMap()['site-2']?.batiments).toEqual([]);
    });

    it('should skip sites already present in the entity map', async () => {
      const { store, httpTesting } = setup();
      mockSiteResource.value.set(mockBatimentListPerSite);

      await store.loadBatimentsForSites(['site-1']);

      expect(mockGetBatiments$).not.toHaveBeenCalled();
      httpTesting.expectNone((req) => req.url.includes('batiments'));
    });
  });

  describe('fetchSiteBatiments', () => {
    it('should refetch and return batiments even when the site is already cached', async () => {
      const { store } = setup();
      mockSiteResource.value.set(mockBatimentListPerSite);

      const batiments = await store.fetchSiteBatiments('site-1');

      expect(mockGetBatiments$).toHaveBeenCalledWith('site-1');
      expect(batiments).toEqual([bat1Props]);
      expect(store.batimentsEntityMap()['site-1']?.batiments).toEqual([bat1Props]);
    });
  });

  describe('loadAllBatiments', () => {
    it('should request the current op on the first call', () => {
      const { store } = setup();
      selectedOpId.set('op-1');

      expect(allParams()).toBeUndefined();

      store.loadAllBatiments();

      expect(store.allBatimentsRequestedOpId()).toBe('op-1');
      expect(allParams()).toBe('op-1');
      expect(mockAllResource.reload).not.toHaveBeenCalled();
    });

    it('should reload in the background when the op was already requested', () => {
      const { store } = setup();
      selectedOpId.set('op-1');

      store.loadAllBatiments();
      store.loadAllBatiments();

      expect(mockAllResource.reload).toHaveBeenCalledOnce();
    });

    it('should go idle after an op change until requested again', () => {
      const { store } = setup();
      selectedOpId.set('op-1');
      store.loadAllBatiments();

      selectedOpId.set('op-2');

      expect(allParams()).toBeUndefined();

      store.loadAllBatiments();

      expect(allParams()).toBe('op-2');
      expect(mockAllResource.reload).not.toHaveBeenCalled();
    });

    it('should not request anything without a selected op', () => {
      const { store } = setup();

      store.loadAllBatiments();

      expect(allParams()).toBeUndefined();
      expect(mockAllResource.reload).not.toHaveBeenCalled();
    });
  });

  describe('refreshSiteBatiments', () => {
    it('should cancel a pending refresh of the same site but keep the one of another site', () => {
      const { store } = setup();
      const firstSite1 = new Subject<BatimentsPayload>();
      const site2 = new Subject<BatimentsPayload>();
      const secondSite1 = new Subject<BatimentsPayload>();
      mockGetBatiments$
        .mockReturnValueOnce(firstSite1)
        .mockReturnValueOnce(site2)
        .mockReturnValueOnce(secondSite1);

      store.refreshSiteBatiments('site-1');
      store.refreshSiteBatiments('site-2');
      store.refreshSiteBatiments('site-1');

      expect(firstSite1.observed).toBe(false);
      expect(site2.observed).toBe(true);
      expect(secondSite1.observed).toBe(true);

      secondSite1.next({ total: 1, items: [bat1Props] });
      site2.next({ total: 1, items: [{ ...bat2Props, id: 'bat-3', siteId: 'site-2' }] });

      expect(store.batimentsEntityMap()['site-1'].batiments).toEqual([bat1Props]);
      expect(store.batimentsEntityMap()['site-2'].batiments.map((b) => b.id)).toEqual([
        'bat-3',
      ]);
    });

    it('should keep the current list when the refresh fails', () => {
      const { store } = setup();
      mockSiteResource.value.set(mockBatimentListPerSite);
      const failing = new Subject<BatimentsPayload>();
      mockGetBatiments$.mockReturnValueOnce(failing);

      store.refreshSiteBatiments('site-1');
      failing.error(new Error('boom'));

      expect(store.batimentsEntityMap()['site-1']).toEqual(mockBatimentListPerSite);
    });
  });

  describe('update', () => {
    const holdServerRefresh = () => mockGetBatiments$.mockReturnValue(NEVER);

    it('should send a PATCH request with the payload', () => {
      const { store, httpTesting } = setup();

      store.update(updatePayload);

      const req = httpTesting.expectOne(patchUrl);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(updatePayload);
      req.flush(updatedBat1);
    });

    it('should not reload the site resource on success', async () => {
      const { store, httpTesting } = setup();

      store.update(updatePayload);

      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      await vi.runAllTimersAsync();

      expect(mockSiteResource.reload).not.toHaveBeenCalled();
    });

    it('should upsert the PATCH response into the site batiments', async () => {
      const { store, httpTesting } = setup();
      mockSiteResource.value.set(mockBatimentListPerSite);
      holdServerRefresh();

      store.update(updatePayload);

      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      await vi.runAllTimersAsync();

      expect(store.batimentsEntityMap()['site-1'].batiments).toEqual([
        updatedBat1,
        bat2Props,
      ]);
    });

    it('should keep the existing emprise when the response has none', async () => {
      const { store, httpTesting } = setup();
      mockSiteResource.value.set({
        id: 'site-1',
        batiments: [{ ...bat1Props, emprise }, bat2Props],
      });
      holdServerRefresh();

      store.update(updatePayload);

      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      await vi.runAllTimersAsync();

      expect(store.batimentsEntityMap()['site-1'].batiments[0]).toEqual({
        ...updatedBat1,
        emprise,
      });
    });

    it('should skip the upsert when the site batiments are not loaded', async () => {
      const { store, httpTesting } = setup();
      holdServerRefresh();

      store.update(updatePayload);

      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      await vi.runAllTimersAsync();

      expect(store.batimentsEntities()).toEqual([]);
    });

    it('should refresh the batiments of the updated site from the API after the event', async () => {
      const { store, httpTesting } = setup();
      mockSiteResource.value.set(mockBatimentListPerSite);
      mockGetBatiments$.mockReturnValueOnce(
        of({ total: 1, items: [{ ...updatedBat1, nom: 'Depuis le serveur' }] }),
      );

      store.update(updatePayload);
      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      await vi.runAllTimersAsync();

      expect(mockGetBatiments$).toHaveBeenCalledWith('site-1');
      expect(store.batimentsEntityMap()['site-1']).toEqual({
        id: 'site-1',
        batiments: [{ ...updatedBat1, nom: 'Depuis le serveur' }],
      });
    });

    it('should load the site batiments from the API even when they were not loaded before', async () => {
      const { store, httpTesting } = setup();

      store.update(updatePayload);
      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      TestBed.flushEffects();
      await vi.runAllTimersAsync();

      expect(mockGetBatiments$).toHaveBeenCalledWith('site-1');
      expect(store.batimentsEntityMap()['site-1']).toEqual({
        id: 'site-1',
        batiments: [bat1Props],
      });
    });

    it('should dispatch updated with the site and batiment ids', async () => {
      const { store, httpTesting } = setup();
      const dispatched: unknown[] = [];
      const subscription = TestBed.inject(Events)
        .on(batimentEvents.updated)
        .subscribe(({ payload }) => dispatched.push(payload));

      store.update(updatePayload);

      httpTesting.expectOne(patchUrl).flush(updatedBat1);
      await vi.runAllTimersAsync();

      expect(dispatched).toEqual([{ siteId: 'site-1', batimentId: 'bat-1' }]);
      subscription.unsubscribe();
    });
  });
});
