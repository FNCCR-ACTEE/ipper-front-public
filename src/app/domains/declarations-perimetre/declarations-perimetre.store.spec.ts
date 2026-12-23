import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { StatutCollectivitesAdherentes } from './declarations-perimetre.models';
import { DeclarationsPerimetreStore } from './declarations-perimetre.store';

const statutUrl = (opId: string): string =>
  ApiBaseService.buildApiUrl(`declarations-op-enfants/${opId}/status`);

function buildStatut(
  overrides: Partial<StatutCollectivitesAdherentes> = {},
): StatutCollectivitesAdherentes {
  return {
    opId: 'op-1',
    declarationValidee: false,
    status: null,
    declaree: false,
    collectivites: null,
    majLe: null,
    majPar: null,
    isAdmin: true,
    administrateurs: [{ nom: 'Martin', prenom: 'Léa' }],
    ...overrides,
  };
}

describe('DeclarationsPerimetreStore — statut des collectivités adhérentes', () => {
  const selectedOpId = signal<string | null>(null);
  const whenStable = (): Promise<void> => TestBed.inject(ApplicationRef).whenStable();

  function setup(): {
    store: InstanceType<typeof DeclarationsPerimetreStore>;
    httpTesting: HttpTestingController;
  } {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OpStore, useValue: { selectedOpId } },
      ],
    });
    return {
      store: TestBed.inject(DeclarationsPerimetreStore),
      httpTesting: TestBed.inject(HttpTestingController),
    };
  }

  beforeEach(() => selectedOpId.set(null));

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should not load anything without a selected OP', () => {
    const { store, httpTesting } = setup();

    TestBed.tick();

    httpTesting.expectNone(() => true);
    expect(store.statut()).toBeUndefined();
  });

  it('should load the status of the selected OP and reload it when the OP changes', async () => {
    const { store, httpTesting } = setup();

    selectedOpId.set('op-1');
    TestBed.tick();
    httpTesting.expectOne(statutUrl('op-1')).flush(buildStatut());
    await whenStable();
    expect(store.statut()?.declaree).toBe(false);

    selectedOpId.set('op-2');
    TestBed.tick();
    httpTesting
      .expectOne(statutUrl('op-2'))
      .flush(buildStatut({ opId: 'op-2', declaree: true }));
    await whenStable();
    expect(store.statut()).toMatchObject({ opId: 'op-2', declaree: true });
  });

  it('should fetch the status again on reloadStatut()', async () => {
    const { store, httpTesting } = setup();
    selectedOpId.set('op-1');
    TestBed.tick();
    httpTesting.expectOne(statutUrl('op-1')).flush(buildStatut());
    await whenStable();

    store.reloadStatut();
    TestBed.tick();
    httpTesting.expectOne(statutUrl('op-1')).flush(buildStatut({ declaree: true }));
    await whenStable();

    expect(store.statut()?.declaree).toBe(true);
  });

  it('should flag the status as resolved once loaded, and unresolved while reloading', async () => {
    const { store, httpTesting } = setup();
    selectedOpId.set('op-1');
    TestBed.tick();
    expect(store.isStatutResolved()).toBe(false);

    httpTesting.expectOne(statutUrl('op-1')).flush(buildStatut());
    await whenStable();
    expect(store.isStatutResolved()).toBe(true);

    store.reloadStatut();
    TestBed.tick();
    expect(store.isStatutResolved()).toBe(false);

    httpTesting.expectOne(statutUrl('op-1')).flush(buildStatut({ declaree: true }));
    await whenStable();
    expect(store.isStatutResolved()).toBe(true);
  });

  it('should flag the status as resolved without a value when the API fails', async () => {
    const { store, httpTesting } = setup();
    selectedOpId.set('op-1');
    TestBed.tick();

    httpTesting
      .expectOne(statutUrl('op-1'))
      .flush(null, { status: 500, statusText: 'Internal Server Error' });
    await whenStable();

    expect(store.isStatutResolved()).toBe(true);
    expect(store.statut()).toBeUndefined();
  });

  it('should POST notify-admins and return the backend counts', async () => {
    const { store, httpTesting } = setup();

    const pending = store.notifyAdmins('op-1');
    const req = httpTesting.expectOne(
      ApiBaseService.buildApiUrl('declarations-op-enfants/op-1/notify-admins'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ total: 2, queued: 2 }, { status: 202, statusText: 'Accepted' });

    await expect(pending).resolves.toEqual({
      status: 'success',
      value: { total: 2, queued: 2 },
    });
  });

  it.each([
    { status: 409, reloaded: true },
    { status: 503, reloaded: false },
  ])('should reload the status only on a 409: $status', async ({ status, reloaded }) => {
    const { store, httpTesting } = setup();
    selectedOpId.set('op-1');
    TestBed.tick();
    httpTesting.expectOne(statutUrl('op-1')).flush(buildStatut());
    await whenStable();

    const pending = store.notifyAdmins('op-1');
    httpTesting
      .expectOne(ApiBaseService.buildApiUrl('declarations-op-enfants/op-1/notify-admins'))
      .flush(null, { status, statusText: 'Error' });
    expect((await pending).status).toBe('error');
    TestBed.tick();

    const reloads = httpTesting.match(statutUrl('op-1'));
    expect(reloads).toHaveLength(reloaded ? 1 : 0);
    reloads.forEach((request) => request.flush(buildStatut({ declaree: true })));
    await whenStable();

    expect(store.statut()?.declaree).toBe(reloaded);
  });
});
