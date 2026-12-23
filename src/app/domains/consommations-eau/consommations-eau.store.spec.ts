import { HttpRequest, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { ConsommationsEauStore } from './consommations-eau.store';

type WaterStore = InstanceType<typeof ConsommationsEauStore>;

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('ConsommationsEauStore', () => {
  const setup = (isWaterMeter = true) => {
    const selectedPdlId = signal<string | null>('pdl-eau');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PdlsStore,
          useValue: { selectedPdlId, isSelectedPdlWaterMeter: signal(isWaterMeter) },
        },
      ],
    });
    const store = TestBed.inject(ConsommationsEauStore);
    const http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    return { store, http };
  };

  const flushReads = (http: HttpTestingController) => {
    http
      .expectOne((req) => req.url === '/api/v1/consommations-eau' && req.method === 'GET')
      .flush({ items: [], total: 0 });
    http
      .expectOne((req) => req.url === '/api/v1/kpis/consommations-eau')
      .flush({
        anneeDerniereConsommation: null,
        derniereDonnee: null,
        repartitionParSite: [],
      });
  };

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should load the history and the indicators of the selected water meter', async () => {
    const { store, http } = setup();

    const history = http.expectOne(
      (req) => req.url === '/api/v1/consommations-eau' && req.method === 'GET',
    );
    expect(history.request.params.get('pdlId')).toBe('pdl-eau');
    history.flush({
      items: [{ annee: 2025, id: 'a', volume: 10, saisieUserName: null, saisieAt: null }],
      total: 1,
    });
    http
      .expectOne((req) => req.url === '/api/v1/kpis/consommations-eau')
      .flush({
        anneeDerniereConsommation: null,
        derniereDonnee: null,
        repartitionParSite: [],
      });
    await settle();

    expect(store.historyValue()?.items[0].volume).toBe(10);
  });

  it('should not call the water routes for another kind of meter', () => {
    const { http } = setup(false);

    http.expectNone('/api/v1/consommations-eau');
  });

  it('should create years with a POST, then reload the history and the indicators', async () => {
    const { store, http } = setup();
    flushReads(http);
    await settle();
    const payload = { pdlId: 'pdl-eau', annees: [{ annee: 2024, volume: 5 }] };

    const result = store.createYears(payload);
    const post = http.expectOne(
      (req) => req.url === '/api/v1/consommations-eau' && req.method === 'POST',
    );
    expect(post.request.body).toEqual(payload);
    post.flush({ items: [], total: 0 });

    expect((await result).status).toBe('success');
    TestBed.tick();
    flushReads(http);
  });

  it.each<[string, (store: WaterStore) => Promise<{ status: string }>]>([
    [
      'POST',
      (store) =>
        store.createYears({ pdlId: 'pdl-eau', annees: [{ annee: 2024, volume: 5 }] }),
    ],
    ['PATCH', (store) => store.correctYear({ id: 'a', volume: 12 })],
    ['DELETE', (store) => store.deleteYears({ pdlId: 'pdl-eau', annees: [2023] })],
  ])('should report a failed %s without reloading', async (method, mutate) => {
    const { store, http } = setup();
    flushReads(http);
    await settle();

    const result = mutate(store);
    http
      .expectOne((req) => req.method === method)
      .flush(null, { status: 500, statusText: 'Server Error' });

    expect((await result).status).toBe('error');
    TestBed.tick();
    http.expectNone((req) => req.method === 'GET');
  });

  it('should correct one year with a PATCH', async () => {
    const { store, http } = setup();
    flushReads(http);

    const result = store.correctYear({ id: 'a', volume: 12 });
    const patch = http.expectOne('/api/v1/consommations-eau/a');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ volume: 12 });
    patch.flush({
      annee: 2025,
      id: 'a',
      volume: 12,
      saisieUserName: null,
      saisieAt: null,
    });

    expect((await result).status).toBe('success');
  });

  it('should delete several years in one call', async () => {
    const { store, http } = setup();
    flushReads(http);

    const result = store.deleteYears({ pdlId: 'pdl-eau', annees: [2023, 2024] });
    const request = http.expectOne(
      (req) => req.url === '/api/v1/consommations-eau' && req.method === 'DELETE',
    );
    expect(request.request.params.get('pdlId')).toBe('pdl-eau');
    expect(request.request.params.getAll('annees')).toEqual(['2023', '2024']);
    request.flush(null);

    expect((await result).status).toBe('success');
  });

  describe('for the annual entry', () => {
    const isEntryHistory = (req: HttpRequest<unknown>) =>
      req.method === 'GET' && req.params.get('pdlId') === 'pdl-new';
    const entryHistory = {
      items: [
        { annee: 2025, id: 'a', volume: 10, saisieUserName: null, saisieAt: null },
        { annee: 2026, id: null, volume: null, saisieUserName: null, saisieAt: null },
      ],
      total: 2,
    };

    const setupEntry = async () => {
      const { store, http } = setup(false);
      store.loadEntryHistory('pdl-new');
      TestBed.tick();
      expect(store.entryHistoryIsLoading()).toBe(true);
      http.expectOne(isEntryHistory).flush(entryHistory);
      await settle();
      return { store, http };
    };

    it('should load the history of a meter that is not the selected one', async () => {
      const { store } = await setupEntry();

      expect(store.enteredYears()).toEqual([2025]);
      expect(store.entryHistoryIsLoading()).toBe(false);
    });

    it('should reload the history when the same meter is opened again', async () => {
      const { store, http } = await setupEntry();

      store.loadEntryHistory('pdl-new');

      expect(store.entryHistoryIsLoading()).toBe(true);
      TestBed.tick();
      http.expectOne(isEntryHistory).flush({
        ...entryHistory,
        items: [
          ...entryHistory.items,
          { annee: 2024, id: 'b', volume: 8, saisieUserName: null, saisieAt: null },
        ],
      });
      await settle();
      expect(store.entryHistoryIsLoading()).toBe(false);
      expect(store.enteredYears()).toEqual([2025, 2024]);
    });

    it('should wait for the reload before announcing the history of the same meter', async () => {
      const { store, http } = await setupEntry();
      let isLoaded = false;

      const loading = store.loadEntryHistory('pdl-new').then(() => (isLoaded = true));
      TestBed.tick();
      await settle();
      expect(isLoaded).toBe(false);

      http.expectOne(isEntryHistory).flush(entryHistory);
      await loading;
      expect(isLoaded).toBe(true);
      expect(store.enteredYears()).toEqual([2025]);
    });

    it('should reuse the history already loaded for the selected meter', async () => {
      const { store, http } = setup();
      http
        .expectOne((req) => req.url === '/api/v1/consommations-eau')
        .flush(entryHistory);
      http.expectOne((req) => req.url === '/api/v1/kpis/consommations-eau').flush({});
      await settle();

      store.loadEntryHistory('pdl-eau');
      TestBed.tick();

      http.expectNone((req) => req.method === 'GET');
      expect(store.entryHistoryIsLoading()).toBe(false);
      expect(store.enteredYears()).toEqual([2025]);

      const result = store.createYears({
        pdlId: 'pdl-eau',
        annees: [{ annee: 2024, volume: 5 }],
      });
      http.expectOne((req) => req.method === 'POST').flush(entryHistory);
      await result;
      TestBed.tick();

      flushReads(http);
    });

    it('should load the history of the selected meter again after a failure', async () => {
      const { store, http } = setup();
      http
        .expectOne((req) => req.url === '/api/v1/consommations-eau')
        .flush(null, { status: 500, statusText: 'Server Error' });
      http.expectOne((req) => req.url === '/api/v1/kpis/consommations-eau').flush({});
      await settle();

      store.loadEntryHistory('pdl-eau');
      TestBed.tick();

      http
        .expectOne((req) => req.url === '/api/v1/consommations-eau')
        .flush(entryHistory);
      await settle();
      expect(store.entryHistoryError()).toBeUndefined();
      expect(store.enteredYears()).toEqual([2025]);
    });

    it.each([409, 422])('should reload the history on a %i refusal', async (status) => {
      const { store, http } = await setupEntry();

      const result = store.createYears({
        pdlId: 'pdl-new',
        annees: [{ annee: 2025, volume: 5 }],
      });
      http
        .expectOne((req) => req.method === 'POST')
        .flush({ detail: [] }, { status, statusText: 'Refused' });

      expect((await result).status).toBe('error');
      TestBed.tick();
      http.expectOne(isEntryHistory).flush(entryHistory);
    });
  });
});
