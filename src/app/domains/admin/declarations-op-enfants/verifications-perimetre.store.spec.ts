import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Events } from '@ngrx/signals/events';
import { ApiBaseService } from '@core/services/api-base.service';
import { verificationPerimetreEvents } from './declarations-op-enfants.events';
import {
  VERIFICATION_DETAIL_FIXTURE,
  VERIFICATIONS_RESPONSE_FIXTURE,
} from './declarations-op-enfants.fixture';
import { AdminVerificationsPerimetreStore } from './verifications-perimetre.store';

const verificationsUrl = ApiBaseService.buildApiUrl(
  'declarations-op-enfants/verifications',
);
const DEFAULT_QUERY =
  'verificationStatus=a_verifier&orderDirection=desc&page=1&pageSize=10';

describe('AdminVerificationsPerimetreStore', () => {
  let store: InstanceType<typeof AdminVerificationsPerimetreStore>;
  let http: HttpTestingController;

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  const flushList = async (
    query: string,
    body = VERIFICATIONS_RESPONSE_FIXTURE,
  ): Promise<void> => {
    TestBed.tick();
    const request = http.expectOne(`${verificationsUrl}?${query}`);
    expect(request.request.method).toBe('GET');
    request.flush(body);
    await whenStable();
  };

  const selectAndFlushDetail = async (): Promise<void> => {
    store.selectDeclaration('verif-1');
    TestBed.tick();
    http.expectOne(`${verificationsUrl}/verif-1`).flush(VERIFICATION_DETAIL_FIXTURE);
    await whenStable();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        AdminVerificationsPerimetreStore,
      ],
    });
    store = TestBed.inject(AdminVerificationsPerimetreStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should load the first page of requests to verify, newest first', async () => {
    await flushList(DEFAULT_QUERY);

    expect(store.verifications()).toEqual(VERIFICATIONS_RESPONSE_FIXTURE.items);
    expect(store.total()).toBe(2);
    expect(store.counts()).toEqual({ aVerifier: 1, verifie: 1 });
    expect(store.isListLoading()).toBe(false);
  });

  it('should drop the status filter and go back to the first page for "all"', async () => {
    await flushList(DEFAULT_QUERY);
    store.setPage(3);
    await flushList(
      'verificationStatus=a_verifier&orderDirection=desc&page=3&pageSize=10',
    );

    store.setStatusFilter(null);

    await flushList('orderDirection=desc&page=1&pageSize=10');
  });

  it('should reload the list with the requested sort direction', async () => {
    await flushList(DEFAULT_QUERY);

    store.setOrderDirection('asc');

    await flushList(
      'verificationStatus=a_verifier&orderDirection=asc&page=1&pageSize=10',
    );
  });

  it('should load the detail of the selected request only', async () => {
    await flushList(DEFAULT_QUERY);
    http.expectNone(`${verificationsUrl}/verif-1`);
    expect(store.detail()).toBeNull();

    await selectAndFlushDetail();

    expect(store.detail()).toEqual(VERIFICATION_DETAIL_FIXTURE);
    expect(store.isDetailLoading()).toBe(false);
  });

  it('should mark a request as verified, refresh the detail and the list, and notify', async () => {
    const received: string[] = [];
    TestBed.inject(Events)
      .on(verificationPerimetreEvents.verified)
      .subscribe((event) => received.push(event.payload));
    await flushList(DEFAULT_QUERY);
    await selectAndFlushDetail();

    const verified = {
      ...VERIFICATION_DETAIL_FIXTURE,
      verificationStatus: 'verifie' as const,
    };
    const pending = store.verifier('verif-1');
    const request = http.expectOne(`${verificationsUrl}/verif-1/verifier`);
    expect(request.request.method).toBe('POST');
    request.flush(verified);

    expect((await pending).status).toBe('success');
    expect(store.detail()).toEqual(verified);
    expect(received).toEqual(['verif-1']);
    await flushList(DEFAULT_QUERY, {
      ...VERIFICATIONS_RESPONSE_FIXTURE,
      items: [],
      total: 0,
    });
    expect(store.total()).toBe(0);
  });

  it('should keep the detail and the list when the verification is refused', async () => {
    await flushList(DEFAULT_QUERY);
    await selectAndFlushDetail();

    const pending = store.verifier('verif-1');
    http
      .expectOne(`${verificationsUrl}/verif-1/verifier`)
      .flush(
        { message: 'Demande déjà vérifiée', name: 'Error', status_code: 400 },
        { status: 400, statusText: 'Bad Request' },
      );

    expect((await pending).status).toBe('error');
    expect(store.detail()).toEqual(VERIFICATION_DETAIL_FIXTURE);
    TestBed.tick();
    http.expectNone((req) => req.url === verificationsUrl);
  });
  it('should expose an empty list and no detail when the API is in error', async () => {
    TestBed.tick();
    http
      .expectOne(`${verificationsUrl}?${DEFAULT_QUERY}`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    store.selectDeclaration('verif-1');
    TestBed.tick();
    http
      .expectOne(`${verificationsUrl}/verif-1`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    await whenStable();

    expect(store.verifications()).toEqual([]);
    expect(store.total()).toBe(0);
    expect(store.counts()).toEqual({ aVerifier: 0, verifie: 0 });
    expect(store.detail()).toBeNull();
    expect(store.listError()).toBeDefined();
  });
});
