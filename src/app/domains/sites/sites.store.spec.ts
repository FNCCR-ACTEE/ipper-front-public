import { TestBed } from '@angular/core/testing';
import { HttpRequest, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { MultiPolygon } from 'geojson';
import { AdresseBan } from '@domains/sites/site-creation.models';

import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import { Usage } from '@shared/tools/usages.utils';

import { addEntity } from '@ngrx/signals/entities';
import { patchState } from '@ngrx/signals';
import { batimentEvents } from '@domains/batiment/batiment.events';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { OpStore } from '@domains/op/op.store';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { SiteStore } from './sites.store';
import { SitesApiService } from './sites.api';
import { siteEvents } from './sites.events';
import {
  AdressePrincipale,
  CreationSiteValues,
  Site,
  SiteBatchDeleteResponse,
  UpdateSiteValues,
} from './sites.models';

describe('SiteSignalStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mockMultiPolygon: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
      ],
    ],
  };

  const mockAdresse: AdressePrincipale = {
    numero: 1,
    nomVoie: 'Rue de la Paix',
    codePostal: '75001',
    codeInsee: '75101',
    nomCommune: 'Paris',
    cleInteropBan: '75101_abc123',
  };

  const mockSite: Site = {
    id: 'site-1',
    nom: 'Site Test',
    opId: 'op-1',
    emprise: mockMultiPolygon,
    adressePrincipale: mockAdresse,
    adresseManuelle: null,
    estNonLocalise: false,
    adresseImport: null,
    parcellesImport: null,
    parcelles: [],
    pdls: [],
    surfaceTotale: 1000,
    estVerifie: true,
    usagePrincipal: 'mairie' as Usage,
    niveauHpe: NiveauHpe.NonAtteint,
    estIncomplet: false,
    surfacesManquantes: 0,
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null) },
        },
      ],
    });

    const store = TestBed.inject(SiteStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have selectedSiteId set to undefined', () => {
      const { store } = setup();

      expect(store.selectedSiteId()).toBeUndefined();
    });

    it('should have selectedSite set to undefined', () => {
      const { store } = setup();

      expect(store.selectedSiteId()).toBeUndefined();
    });

    it('should have exportLoading set to false', () => {
      const { store } = setup();

      expect(store.exportLoading()).toBe(false);
    });

    it('should have empty entities', () => {
      const { store } = setup();

      expect(store.entities()).toEqual([]);
    });
  });

  describe('setSelectedSiteId', () => {
    it('should update the selectedSiteId state', () => {
      const { store } = setup();

      store.setSelectedSiteId('site-123');

      expect(store.selectedSiteId()).toBe('site-123');
    });

    it('should allow changing the selected site id', () => {
      const { store } = setup();

      store.setSelectedSiteId('site-1');
      store.setSelectedSiteId('site-2');

      expect(store.selectedSiteId()).toBe('site-2');
    });

    it('should allow setting selectedSiteId to undefined', () => {
      const { store } = setup();

      store.setSelectedSiteId('site-1');
      store.setSelectedSiteId(undefined);

      expect(store.selectedSiteId()).toBeUndefined();
    });
  });

  describe('siteHistoryActivities', () => {
    it('should be empty instead of throwing when the history API is in error', async () => {
      const { store, httpTesting } = setup();
      store.setSelectedSiteId('site-1');
      TestBed.tick();

      httpTesting
        .expectOne((req) => req.url.includes('audits/activities/by-site'))
        .flush(null, { status: 404, statusText: 'Not Found' });
      await vi.runAllTimersAsync();

      expect(store.siteHistoryActivities()).toEqual([]);
      expect(store.siteHistoryError()).toBeDefined();
    });
  });

  describe('selectedSite computed', () => {
    it('should return undefined when no site id is selected', () => {
      const { store } = setup();

      expect(store.selectedSiteId()).toBeUndefined();
    });

    it('should return undefined when selected id has no matching entity', () => {
      const { store } = setup();

      store.setSelectedSiteId('non-existent');

      expect(store.selectedSite()).toBeUndefined();
    });

    it('should return the site entity when a matching entity exists', () => {
      const { store } = setup();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));

      store.setSelectedSiteId('site-1');

      expect(store.selectedSite()).toEqual(mockSite);
    });

    it('should update when the selected site id changes', () => {
      const { store } = setup();
      const secondSite: Site = { ...mockSite, id: 'site-2', nom: 'Site 2' };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(secondSite));

      store.setSelectedSiteId('site-1');
      expect(store.selectedSite()).toEqual(mockSite);

      store.setSelectedSiteId('site-2');
      expect(store.selectedSite()).toEqual(secondSite);
    });
  });

  describe('launchExport', () => {
    it('should set exportLoading to true during export', async () => {
      const { store } = setup();

      const siteApiService = TestBed.inject(SitesApiService);
      vi.spyOn(siteApiService, 'downloadSiteExport').mockReturnValue(Promise.resolve());

      store.launchExport();

      expect(store.exportLoading()).toBe(true);

      await vi.runAllTimersAsync();

      expect(store.exportLoading()).toBe(false);
    });

    it('should call downloadSiteExport on the API service', async () => {
      const { store } = setup();

      const siteApiService = TestBed.inject(SitesApiService);
      vi.spyOn(siteApiService, 'downloadSiteExport').mockReturnValue(Promise.resolve());

      store.launchExport();
      await vi.runAllTimersAsync();

      expect(siteApiService.downloadSiteExport).toHaveBeenCalled();
    });
  });

  describe('create', () => {
    const createPayload: CreationSiteValues = {
      opId: 'op-1',
      nom: 'New Site',
      estVerifie: false,
      emprise: mockMultiPolygon,
      usagePrincipal: 'mairie' as Usage,
      adressePrincipale: mockAdresse.cleInteropBan,
      batiments: [],
      parcelles: [],
    };

    it('should send a POST request with the payload', () => {
      const { store, httpTesting } = setup();

      store.create(createPayload);

      const req = httpTesting.expectOne(ApiBaseService.buildApiUrl('sites'));
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(createPayload);
      req.flush(mockSite);
    });

    it('should call reload on the siteResource after success', async () => {
      const { store, httpTesting } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      vi.spyOn(siteApiService.sitesListResource, 'reload');

      store.create(createPayload);

      const req = httpTesting.expectOne(ApiBaseService.buildApiUrl('sites'));
      req.flush(mockSite);
      await vi.runAllTimersAsync();

      expect(siteApiService.sitesListResource.reload).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const mockAdresse: AdresseBan = {
      cleInteropBan: '75101_abc123',
      numero: 12,
      nomVoie: 'Rue de la Paix',
      codePostal: '75002',
      codeInsee: '75101',
      nomCommune: 'Paris',
      position: null,
    };

    const updatePayload: UpdateSiteValues = {
      id: 'site-1',
      nom: 'Site Renamed',
      estVerifie: true,
      usagePrincipal: 'mairie',
      adressePrincipale: mockAdresse.cleInteropBan,
    };

    it('should send a PATCH request with the full payload', () => {
      const { store, httpTesting } = setup();

      store.update(updatePayload);

      const req = httpTesting.expectOne(ApiBaseService.buildApiUrl('sites/site-1'));
      expect(req.request.method).toBe('PATCH');
      expect(JSON.parse(JSON.stringify(req.request.body))).toEqual({
        nom: 'Site Renamed',
        usagePrincipal: 'mairie',
        adressePrincipale: mockAdresse.cleInteropBan,
      });
      req.flush({ ...mockSite, nom: 'Site Renamed' });
    });

    it('should upsert the response and dispatch updated with the site id', async () => {
      const { store, httpTesting } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      vi.spyOn(siteApiService.sitesListResource, 'reload');
      const dispatched: unknown[] = [];
      const subscription = TestBed.inject(Events)
        .on(siteEvents.updated)
        .subscribe(({ payload }) => dispatched.push(payload));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));

      store.update(updatePayload);

      const req = httpTesting.expectOne(ApiBaseService.buildApiUrl('sites/site-1'));
      req.flush({ ...mockSite, nom: 'Site Renamed' });
      await vi.runAllTimersAsync();

      expect(store.entityMap()['site-1'].nom).toBe('Site Renamed');
      expect(dispatched).toEqual([{ siteId: 'site-1' }]);
      expect(siteApiService.sitesListResource.reload).not.toHaveBeenCalled();
      subscription.unsubscribe();
    });
  });

  describe('on siteEvents.updated', () => {
    it('should reload the history only when the updated site is selected', () => {
      const { store } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      const historyReload = vi.spyOn(siteApiService.siteHistoryResource, 'reload');
      const listReload = vi.spyOn(siteApiService.sitesListResource, 'reload');
      store.setSelectedSiteId('site-1');

      TestBed.inject(Dispatcher).dispatch(siteEvents.updated({ siteId: 'site-2' }));
      TestBed.flushEffects();
      expect(historyReload).not.toHaveBeenCalled();

      TestBed.inject(Dispatcher).dispatch(siteEvents.updated({ siteId: 'site-1' }));
      TestBed.flushEffects();
      expect(historyReload).toHaveBeenCalledOnce();
      expect(listReload).not.toHaveBeenCalled();

      TestBed.inject(HttpTestingController)
        .match(() => true)
        .forEach((req) => req.flush([]));
    });
  });

  describe('on siteEvents.deleted', () => {
    const setupWithSpies = () => {
      const { store } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      const historyReload = vi.spyOn(siteApiService.siteHistoryResource, 'reload');
      const listReload = vi.spyOn(siteApiService.sitesListResource, 'reload');
      store.setSelectedSiteId('site-1');
      return { store, historyReload, listReload };
    };

    const flushPendingRequests = () =>
      TestBed.inject(HttpTestingController)
        .match(() => true)
        .forEach((req) => req.flush([]));

    it('should forget the selected site without reloading its history when it is deleted', () => {
      const { store, historyReload, listReload } = setupWithSpies();

      TestBed.inject(Dispatcher).dispatch(
        siteEvents.deleted({ siteIds: ['site-1', 'site-2'] }),
      );
      TestBed.flushEffects();

      expect(listReload).toHaveBeenCalledOnce();
      expect(historyReload).not.toHaveBeenCalled();
      expect(store.selectedSiteId()).toBeUndefined();
      flushPendingRequests();
    });

    it('should reload the history of the selected site when other sites are deleted', () => {
      const { store, historyReload } = setupWithSpies();

      TestBed.inject(Dispatcher).dispatch(siteEvents.deleted({ siteIds: ['site-2'] }));
      TestBed.flushEffects();

      expect(historyReload).toHaveBeenCalledOnce();
      expect(store.selectedSiteId()).toBe('site-1');
      flushPendingRequests();
    });
  });

  describe('verifier', () => {
    const verifierUrl = ApiBaseService.buildApiUrl('sites/site-1/verifier');

    const setupWithEvents = () => {
      const { store, httpTesting } = setup();
      const dispatched: string[] = [];
      const subscription = TestBed.inject(Events)
        .on(siteEvents.verified, siteEvents.verificationBlocked)
        .subscribe(({ type }) => dispatched.push(type));

      return { store, httpTesting, dispatched, subscription };
    };

    it('should dispatch verified when the site is successfully verified', async () => {
      const { store, httpTesting, dispatched, subscription } = setupWithEvents();

      store.verifier('site-1');
      httpTesting.expectOne(verifierUrl).flush(mockSite);
      await vi.runAllTimersAsync();

      expect(dispatched).toEqual([siteEvents.verified.type]);
      subscription.unsubscribe();
    });

    it('should dispatch verificationBlocked when the API answers 422', async () => {
      const { store, httpTesting, dispatched, subscription } = setupWithEvents();

      store.verifier('site-1');
      const req = httpTesting.expectOne(verifierUrl);

      expect(req.request.context.get(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION)).toBe(true);

      req.flush({ message: 'Informations manquantes' }, { status: 422, statusText: '' });
      await vi.runAllTimersAsync();

      expect(dispatched).toEqual([siteEvents.verificationBlocked.type]);
      subscription.unsubscribe();
    });

    it('should not dispatch anything when the failure is technical', async () => {
      const { store, httpTesting, dispatched, subscription } = setupWithEvents();

      store.verifier('site-1');
      httpTesting.expectOne(verifierUrl).flush('boom', { status: 500, statusText: '' });
      await vi.runAllTimersAsync();

      expect(dispatched).toEqual([]);
      subscription.unsubscribe();
    });
  });

  describe('batchDeleteSites', () => {
    const batchDeleteUrl = ApiBaseService.buildApiUrl('sites/batch-delete');

    const batchDeleteResponse = (
      resultats: SiteBatchDeleteResponse['resultats'],
    ): SiteBatchDeleteResponse => ({
      total: resultats.length,
      sitesSupprimes: resultats.filter(({ statut }) => statut === 'success').length,
      sitesEnEchec: resultats.filter(({ statut }) => statut === 'failure').length,
      resultats,
    });

    const setupWithEvents = () => {
      const { store, httpTesting } = setup();
      const dispatched: string[][] = [];
      const subscription = TestBed.inject(Events)
        .on(siteEvents.deleted)
        .subscribe(({ payload }) => dispatched.push(payload.siteIds));

      return { store, httpTesting, dispatched, subscription };
    };

    it('should POST the site ids to the batch delete endpoint', async () => {
      const { store, httpTesting, subscription } = setupWithEvents();

      store.batchDeleteSites(['site-1', 'site-2']);
      const req = httpTesting.expectOne(batchDeleteUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ siteIds: ['site-1', 'site-2'] });

      req.flush(batchDeleteResponse([]));
      await vi.runAllTimersAsync();
      subscription.unsubscribe();
    });

    it('should dispatch deleted with the deleted site ids only', async () => {
      const { store, httpTesting, dispatched, subscription } = setupWithEvents();

      store.batchDeleteSites(['site-1', 'site-2']);
      httpTesting.expectOne(batchDeleteUrl).flush(
        batchDeleteResponse([
          { siteId: 'site-1', statut: 'success', raison: null },
          { siteId: 'site-2', statut: 'failure', raison: 'Ressource introuvable.' },
        ]),
      );
      await vi.runAllTimersAsync();

      expect(dispatched).toEqual([['site-1']]);
      subscription.unsubscribe();
    });

    it('should not dispatch deleted when every site failed', async () => {
      const { store, httpTesting, dispatched, subscription } = setupWithEvents();

      store.batchDeleteSites(['site-1']);
      httpTesting
        .expectOne(batchDeleteUrl)
        .flush(
          batchDeleteResponse([
            { siteId: 'site-1', statut: 'failure', raison: 'Ressource introuvable.' },
          ]),
        );
      await vi.runAllTimersAsync();

      expect(dispatched).toEqual([]);
      subscription.unsubscribe();
    });
  });

  describe('refreshSite', () => {
    const siteUrl = ApiBaseService.buildApiUrl('sites/site-1');

    it('should GET the site and upsert it without its batiments', async () => {
      const { store, httpTesting } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      vi.spyOn(siteApiService.sitesListResource, 'reload');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));

      store.refreshSite('site-1');

      const req = httpTesting.expectOne(siteUrl);
      expect(req.request.method).toBe('GET');
      req.flush({ ...mockSite, surfaceTotale: 1200, batiments: [{ id: 'bat-1' }] });
      await vi.runAllTimersAsync();

      expect(store.entityMap()['site-1']).toEqual({ ...mockSite, surfaceTotale: 1200 });
      expect(store.entityMap()['site-1']).not.toHaveProperty('batiments');
      expect(siteApiService.sitesListResource.reload).not.toHaveBeenCalled();
    });

    it('should keep the current entity when the request fails', async () => {
      const { store, httpTesting } = setup();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));

      store.refreshSite('site-1');

      httpTesting.expectOne(siteUrl).flush('boom', { status: 500, statusText: '' });
      await vi.runAllTimersAsync();

      expect(store.entityMap()['site-1']).toEqual(mockSite);
    });

    it('should cancel a pending refresh of the same site when a new one starts', async () => {
      const { store, httpTesting } = setup();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));

      store.refreshSite('site-1');
      store.refreshSite('site-1');

      const [older, latest] = httpTesting.match(siteUrl);
      expect(older.cancelled).toBe(true);
      latest.flush({ ...mockSite, surfaceTotale: 2000, batiments: [] });
      await vi.runAllTimersAsync();

      expect(store.entityMap()['site-1'].surfaceTotale).toBe(2000);
    });

    it('should not cancel the refresh of another site', async () => {
      const { store, httpTesting } = setup();
      const site2: Site = { ...mockSite, id: 'site-2', nom: 'Site 2' };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(site2));

      store.refreshSite('site-1');
      store.refreshSite('site-2');

      const [first, second] = httpTesting.match(() => true);
      expect(first.cancelled).toBe(false);
      expect(second.cancelled).toBe(false);
      first.flush({ ...mockSite, surfaceTotale: 1500, batiments: [] });
      second.flush({ ...site2, surfaceTotale: 2500, batiments: [] });
      await vi.runAllTimersAsync();

      expect(store.entityMap()['site-1'].surfaceTotale).toBe(1500);
      expect(store.entityMap()['site-2'].surfaceTotale).toBe(2500);
    });
  });

  describe('on batimentEvents.updated', () => {
    const siteUrl = ApiBaseService.buildApiUrl('sites/site-1');
    const isHistoryRequest = (req: HttpRequest<unknown>) =>
      req.url.includes('audits/activities/by-site');

    const dispatchUpdated = (siteId: string) => {
      TestBed.inject(Dispatcher).dispatch(
        batimentEvents.updated({ siteId, batimentId: 'bat-1' }),
      );
      TestBed.flushEffects();
    };

    const flushPendingRequests = (httpTesting: HttpTestingController) => {
      TestBed.flushEffects();
      httpTesting
        .match(() => true)
        .forEach((req) =>
          req.flush(isHistoryRequest(req.request) ? [] : { ...mockSite, batiments: [] }),
        );
    };

    it('should refresh the updated site instead of reloading the list', async () => {
      const { store, httpTesting } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      vi.spyOn(siteApiService.sitesListResource, 'reload');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(store as any, addEntity(mockSite));

      dispatchUpdated('site-1');

      httpTesting
        .expectOne(siteUrl)
        .flush({ ...mockSite, estVerifie: false, batiments: [] });
      await vi.runAllTimersAsync();

      expect(store.entityMap()['site-1'].estVerifie).toBe(false);
      expect(siteApiService.sitesListResource.reload).not.toHaveBeenCalled();
    });

    it('should reload the history only when the updated site is selected', async () => {
      const { store, httpTesting } = setup();
      const siteApiService = TestBed.inject(SitesApiService);
      const historyReload = vi.spyOn(siteApiService.siteHistoryResource, 'reload');
      store.setSelectedSiteId('site-1');

      dispatchUpdated('site-2');
      expect(historyReload).not.toHaveBeenCalled();

      dispatchUpdated('site-1');
      expect(historyReload).toHaveBeenCalledOnce();

      flushPendingRequests(httpTesting);
      await vi.runAllTimersAsync();
      flushPendingRequests(httpTesting);
    });
  });

  describe('isInitialLoading', () => {
    const isSitesListRequest = (req: HttpRequest<unknown>) =>
      req.method === 'GET' && req.url === ApiBaseService.buildApiUrl('sites');

    const selectOp = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      patchState(TestBed.inject(OpStore) as any, { selectedOpId: 'op-1' });
      TestBed.flushEffects();
    };

    it('should be true during the first load and false once loaded', async () => {
      const { store, httpTesting } = setup();

      selectOp();

      expect(store.isInitialLoading()).toBe(true);
      httpTesting.expectOne(isSitesListRequest).flush({ total: 1, items: [mockSite] });
      await vi.runAllTimersAsync();

      expect(store.isInitialLoading()).toBe(false);
      expect(store.entities()).toEqual([mockSite]);
    });

    it('should stay false while the list is reloading', async () => {
      const { store, httpTesting } = setup();
      selectOp();
      httpTesting.expectOne(isSitesListRequest).flush({ total: 1, items: [mockSite] });
      await vi.runAllTimersAsync();

      store.reload();
      TestBed.flushEffects();

      expect(store.isLoading()).toBe(true);
      expect(store.isInitialLoading()).toBe(false);
      httpTesting.expectOne(isSitesListRequest).flush({ total: 1, items: [mockSite] });
      await vi.runAllTimersAsync();
    });
  });
});
