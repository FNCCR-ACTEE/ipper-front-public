import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { AdminProposition, AdminPropositionsResponse } from './admin-propositions.models';
import { AdminPropositionsStore } from './admin-propositions.store';

const OP_ID = '219400012';
const LIST_URL = ApiBaseService.buildApiUrl('users/admin-propositions');
const PROPOSE_URL = ApiBaseService.buildApiUrl('users/propose-admin');

const PROPOSITION: AdminProposition = {
  email: 'maire@commune.fr',
  createdAt: '2026-11-16T09:30:00Z',
  proposedBy: { nom: 'Durand', prenom: 'Alice' },
};

describe('AdminPropositionsStore', () => {
  let store: InstanceType<typeof AdminPropositionsStore>;
  let httpTesting: HttpTestingController;

  function expectList(): TestRequest {
    return httpTesting.expectOne(
      (request) =>
        request.method === 'GET' &&
        request.url === LIST_URL &&
        request.params.get('opId') === OP_ID,
    );
  }

  async function flushList(items: AdminProposition[]): Promise<void> {
    TestBed.tick();
    const response: AdminPropositionsResponse = { items, total: items.length };
    expectList().flush(response);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OpStore, useValue: { selectedOpId: signal(OP_ID) } },
      ],
    });
    store = TestBed.inject(AdminPropositionsStore);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should not load the propositions until a component tracks them', async () => {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();

    httpTesting.expectNone(LIST_URL);
    expect(store.propositions()).toEqual([]);
  });

  it('should load the propositions of the selected OP once tracked', async () => {
    store.track();
    TestBed.tick();
    const request = expectList();
    expect(request.request.context.get(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION)).toBe(
      true,
    );
    request.flush({ items: [PROPOSITION], total: 1 });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.propositions()).toEqual([PROPOSITION]);
    expect(store.isLoading()).toBe(false);
  });

  it('should post the emails and reload the propositions after a successful send', async () => {
    store.track();
    await flushList([]);

    const promise = store.proposeAdmin({
      opId: OP_ID,
      emails: ['maire@commune.fr', 'dgs@commune.fr'],
    });

    const request = httpTesting.expectOne(PROPOSE_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      opId: OP_ID,
      emails: ['maire@commune.fr', 'dgs@commune.fr'],
    });
    expect(request.request.context.get(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION)).toBe(
      true,
    );
    request.flush({ total: 2, queued: 2, failedEmails: [] });

    await expect(promise).resolves.toEqual({
      status: 'success',
      value: { total: 2, queued: 2, failedEmails: [] },
    });

    await flushList([PROPOSITION]);
    expect(store.propositions()).toEqual([PROPOSITION]);
  });

  it('should not reload the propositions when the send fails', async () => {
    store.track();
    await flushList([PROPOSITION]);

    const promise = store.proposeAdmin({ opId: OP_ID, emails: ['maire@commune.fr'] });
    httpTesting
      .expectOne(PROPOSE_URL)
      .flush(null, { status: 503, statusText: 'Service Unavailable' });

    const result = await promise;
    expect(result.status).toBe('error');

    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    httpTesting.expectNone(LIST_URL);
    expect(store.propositions()).toEqual([PROPOSITION]);
  });
});
