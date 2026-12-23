import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { ApiBaseService } from '@core/services/api-base.service';
import { privateDemandesAccesFixture } from '@domains/admin/demandes-acces/demandes-acces.fixture';
import { UNKNOWN_PENDING_COUNTS } from '@domains/admin/demandes-acces/demandes-acces.models';
import { TypeOP } from '@domains/op/op.models';
import { AdminDemandesAjoutApiService } from './demandes-ajout.api';
import {
  demandesCreationOpFixture,
  demandesCreationOpResponseFixture,
} from './demandes-ajout.fixture';
import { CreateDemandeCreationOpPayload } from './demandes-ajout.models';

describe('AdminDemandesAjoutApiService', () => {
  const creationUrl = ApiBaseService.buildApiUrl('demandes-creation-op');
  const accesUrl = ApiBaseService.buildApiUrl('demandes-acces');

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    return {
      service: TestBed.inject(AdminDemandesAjoutApiService),
      http: TestBed.inject(HttpTestingController),
    };
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.useRealTimers();
  });

  it('should read the creation requests from the paginated list', () => {
    const { service, http } = setup();
    const emissions: (typeof demandesCreationOpFixture)[] = [];
    service.streamDemandesCreationOp().subscribe((demandes) => emissions.push(demandes));

    const request = http.expectOne(`${creationUrl}?page=1&pageSize=100`);
    expect(request.request.method).toBe('GET');
    request.flush(demandesCreationOpResponseFixture);

    expect(emissions).toEqual([demandesCreationOpFixture]);
  });

  it('should post a creation request with the fields known by the requester', async () => {
    const { service, http } = setup();
    const payload: CreateDemandeCreationOpPayload = {
      siren: '130018310',
      nom: 'CEREMA',
      source: 'external_api',
      requestedById: 'user-1',
      requestedByEmail: 'ada@cerema.fr',
      requestedByPrenom: 'Ada',
      requestedByNom: 'Lovelace',
    };
    const pending = service.createDemandeCreationOp(payload);

    const request = http.expectOne(creationUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush(demandesCreationOpFixture[0]);

    await expect(pending).resolves.toEqual(demandesCreationOpFixture[0]);
  });

  it('should read the creation request state of the connected user', async () => {
    const { service, http } = setup();
    const state = {
      nom: 'MINISTERE DE LA DEFENSE',
      requestedAt: '2026-09-23T10:15:00+00:00',
      requestedByMe: true,
      siren: '479766842',
      state: 'pending',
    };
    const pending = service.getDemandeCreationOpState();

    const request = http.expectOne(`${creationUrl}/state`);
    expect(request.request.method).toBe('GET');
    request.flush(state);

    await expect(pending).resolves.toEqual(state);
  });

  it('should treat a missing state as no request', async () => {
    const { service, http } = setup();
    const pending = service.getDemandeCreationOpState();

    http
      .expectOne(`${creationUrl}/state`)
      .flush('missing', { status: 404, statusText: 'Not Found' });

    await expect(pending).resolves.toBeNull();
  });

  describe('mutation requests', () => {
    it('should describe the accept request', () => {
      const { service } = setup();

      expect(service.acceptDemandeCreationOp('op-1', TypeOP.AUTRE)).toEqual({
        url: `${creationUrl}/op-1/accept`,
        method: 'POST',
        body: { typeOp: TypeOP.AUTRE },
      });
    });

    it('should describe the refuse request with its reason', () => {
      const { service } = setup();

      expect(service.refuseDemandeCreationOp('op-1')).toEqual({
        url: `${creationUrl}/op-1/refuse`,
        method: 'POST',
        body: { refusalReason: 'refusal' },
      });
      expect(service.refuseDemandeCreationOp('op-1', 'Hors périmètre').body).toEqual({
        refusalReason: 'Hors périmètre',
      });
    });
  });

  describe('createListResource', () => {
    it('should load the creation requests', async () => {
      const { service, http } = setup();
      const listResource = TestBed.runInInjectionContext(() =>
        service.createListResource(),
      );
      expect(listResource.value()).toEqual([]);

      await vi.runAllTimersAsync();
      http
        .expectOne(`${creationUrl}?page=1&pageSize=100`)
        .flush(demandesCreationOpResponseFixture);
      await vi.runAllTimersAsync();

      expect(listResource.value()).toEqual(demandesCreationOpFixture);
    });
  });

  describe('createPendingCountsResource', () => {
    it('should count pending creation requests and private access requests', async () => {
      const { service, http } = setup();
      const countsResource = TestBed.runInInjectionContext(() =>
        service.createPendingCountsResource(),
      );
      expect(countsResource.value()).toEqual(UNKNOWN_PENDING_COUNTS);

      await vi.runAllTimersAsync();
      http.expectOne(`${creationUrl}?page=1&pageSize=1`).flush({
        ...demandesCreationOpResponseFixture,
        items: [],
        counts: { pending: 4, accepted: 1, refused: 1 },
      });
      http
        .expectOne(`${accesUrl}?typeOrganisation=private&page=1&pageSize=1`)
        .flush(privateDemandesAccesFixture);
      await vi.runAllTimersAsync();

      expect(countsResource.value()).toEqual({ public: 4, private: 3 });
    });
  });
});
