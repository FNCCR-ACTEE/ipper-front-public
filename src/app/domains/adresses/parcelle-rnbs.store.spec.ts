import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { RNB } from '@domains/adresses/adresses.models';
import { ParcelleRnbsStore } from './parcelle-rnbs.store';

function createRnb(rnbId: string): RNB {
  return {
    rnbId,
    adresses: [],
    emprise: { type: 'Polygon', coordinates: [] },
    position: { type: 'Point', coordinates: [2.35, 48.85] },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('ParcelleRnbsStore', () => {
  let store: InstanceType<typeof ParcelleRnbsStore>;
  let getRnbsByParcelle: ReturnType<typeof vi.fn>;
  let pending: Record<string, ReturnType<typeof deferred<RNB[]>>>;

  beforeEach(() => {
    pending = {};
    getRnbsByParcelle = vi.fn((reference: string) => {
      pending[reference] = deferred<RNB[]>();
      return pending[reference].promise;
    });
    TestBed.configureTestingModule({
      providers: [{ provide: AdressesApiService, useValue: { getRnbsByParcelle } }],
    });
    store = TestBed.inject(ParcelleRnbsStore);
  });

  it('should store the RNB of every parcelle loaded concurrently', async () => {
    store.loadForParcelles(['REF001', 'REF002', 'REF003']);

    pending['REF002'].resolve([createRnb('rnb-2')]);
    pending['REF003'].resolve([createRnb('rnb-3')]);
    pending['REF001'].resolve([createRnb('rnb-1')]);
    await Promise.resolve();

    expect(store.rnbsByParcelle()).toEqual({
      REF001: [createRnb('rnb-1')],
      REF002: [createRnb('rnb-2')],
      REF003: [createRnb('rnb-3')],
    });
    expect(store.loadingParcelles()).toEqual([]);
  });

  it('should flag the parcelles being loaded', async () => {
    store.loadForParcelles(['REF001']);

    expect(store.isLoading(['REF001'])).toBe(true);
    expect(store.isLoading(['REF002'])).toBe(false);

    pending['REF001'].resolve([]);
    await Promise.resolve();

    expect(store.isLoading(['REF001'])).toBe(false);
  });

  it('should not reload a parcelle already loaded or being loaded', async () => {
    store.loadForParcelles(['REF001']);
    store.loadForParcelles(['REF001']);
    pending['REF001'].resolve([]);
    await Promise.resolve();
    store.loadForParcelles(['REF001']);

    expect(getRnbsByParcelle).toHaveBeenCalledTimes(1);
  });

  it('should load the parcelles added to a reactive selection', async () => {
    const references = signal<string[]>(['REF001']);
    TestBed.runInInjectionContext(() => store.loadForParcelles(references));
    TestBed.tick();

    references.set(['REF001', 'REF002']);
    TestBed.tick();

    expect(getRnbsByParcelle.mock.calls.map(([reference]) => reference)).toEqual([
      'REF001',
      'REF002',
    ]);
  });

  it('should not cache a failed load and retry it on the next emission', async () => {
    store.loadForParcelles(['REF001']);
    pending['REF001'].reject(new Error('500'));
    await Promise.resolve();

    expect(store.rnbsByParcelle()).toEqual({});
    expect(store.isLoading(['REF001'])).toBe(false);

    store.loadForParcelles(['REF001']);

    expect(getRnbsByParcelle).toHaveBeenCalledTimes(2);
  });
});
