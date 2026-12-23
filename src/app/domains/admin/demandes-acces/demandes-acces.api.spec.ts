import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { ApiBaseService } from '@core/services/api-base.service';
import { AdminDemandesAccesApiService } from './demandes-acces.api';
import {
  privateDemandesAccesFixture,
  publicDemandesAccesFixture,
} from './demandes-acces.fixture';
import { DemandeAcces, DemandesAccesResponse } from './demandes-acces.models';

describe('AdminDemandesAccesApiService', () => {
  const demandesUrl = ApiBaseService.buildApiUrl('demandes-acces');

  const pageOf = (
    items: DemandeAcces[],
    page: number,
    totalPages: number,
  ): DemandesAccesResponse => ({
    ...privateDemandesAccesFixture,
    items,
    page,
    totalPages,
  });

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    return {
      service: TestBed.inject(AdminDemandesAccesApiService),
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

  describe('createUserDemandesResource', () => {
    it('should load every private demande of the user, whatever its status', async () => {
      vi.useRealTimers();
      const { service, http } = setup();
      const userId = signal<string | undefined>('user-10');
      const demandes = TestBed.runInInjectionContext(() =>
        service.createUserDemandesResource(userId),
      );

      TestBed.tick();
      http
        .expectOne(
          `${demandesUrl}?userId=user-10&typeOrganisation=private&page=1&pageSize=100`,
        )
        .flush(privateDemandesAccesFixture);
      await TestBed.inject(ApplicationRef).whenStable();

      expect(demandes.value()).toEqual(privateDemandesAccesFixture.items);
    });

    it('should not call the API while no user is selected', () => {
      const { service, http } = setup();
      const demandes = TestBed.runInInjectionContext(() =>
        service.createUserDemandesResource(() => undefined),
      );

      TestBed.tick();
      http.expectNone(() => true);

      expect(demandes.value()).toEqual([]);
    });
  });

  describe('streamDemandesAcces', () => {
    it('should emit once and complete when there is a single page of 100', () => {
      const { service, http } = setup();
      const emissions: DemandeAcces[][] = [];
      let completed = false;
      service.streamDemandesAcces({ typeOrganisation: 'public' }).subscribe({
        next: (demandes) => emissions.push(demandes),
        complete: () => (completed = true),
      });

      http
        .expectOne(`${demandesUrl}?typeOrganisation=public&page=1&pageSize=100`)
        .flush(publicDemandesAccesFixture);

      expect(emissions).toEqual([publicDemandesAccesFixture.items]);
      expect(completed).toBe(true);
    });

    it('should emit the first page then the list completed by each next page', () => {
      const { service, http } = setup();
      const emissions: DemandeAcces[][] = [];
      let completed = false;
      service.streamDemandesAcces({ typeOrganisation: 'private' }).subscribe({
        next: (demandes) => emissions.push(demandes),
        complete: () => (completed = true),
      });

      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=1&pageSize=100`)
        .flush({ ...privateDemandesAccesFixture, total: 7, totalPages: 3 });

      expect(emissions).toHaveLength(1);
      expect(emissions[0]).toHaveLength(5);
      expect(completed).toBe(false);

      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=2&pageSize=100`)
        .flush(pageOf([{ ...privateDemandesAccesFixture.items[0], id: 'priv-6' }], 2, 3));

      expect(emissions).toHaveLength(2);
      expect(emissions[1].map((demande) => demande.id).at(-1)).toBe('priv-6');
      expect(completed).toBe(false);

      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=3&pageSize=100`)
        .flush(pageOf([{ ...privateDemandesAccesFixture.items[0], id: 'priv-7' }], 3, 3));

      expect(emissions).toHaveLength(3);
      expect(emissions[2]).toHaveLength(7);
      expect(emissions[2].map((demande) => demande.id).slice(-2)).toEqual([
        'priv-6',
        'priv-7',
      ]);
      expect(completed).toBe(true);
    });

    it('should stop on its own page counter even if the api repeats the page number', () => {
      const { service, http } = setup();
      const emissions: DemandeAcces[][] = [];
      service
        .streamDemandesAcces({ typeOrganisation: 'private' })
        .subscribe((demandes) => emissions.push(demandes));

      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=1&pageSize=100`)
        .flush({ ...privateDemandesAccesFixture, total: 6, totalPages: 2 });
      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=2&pageSize=100`)
        .flush(pageOf([{ ...privateDemandesAccesFixture.items[0], id: 'priv-6' }], 1, 2));

      expect(emissions).toHaveLength(2);
    });
  });

  describe('getDemandesAccesCounts', () => {
    it('should read the counts of one organisation type with a single item page', async () => {
      const { service, http } = setup();
      const pending = service.getDemandesAccesCounts({ typeOrganisation: 'private' });

      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=1&pageSize=1`)
        .flush({ ...privateDemandesAccesFixture, items: [] });

      await expect(pending).resolves.toEqual(privateDemandesAccesFixture.counts);
    });
  });

  describe('mutation requests', () => {
    it('should describe the accept request with the chosen role', () => {
      const { service } = setup();

      expect(service.acceptDemandeAcces('op-1', 'reader')).toEqual({
        url: `${demandesUrl}/op-1/accept`,
        method: 'POST',
        body: { role: 'reader' },
      });
    });

    it('should describe the refuse request with its reason', () => {
      const { service } = setup();

      expect(service.refuseDemandeAcces('op-1', 'Hors périmètre')).toEqual({
        url: `${demandesUrl}/op-1/refuse`,
        method: 'POST',
        body: { refusalReason: 'Hors périmètre' },
      });
    });
  });

  describe('createListResource', () => {
    it('should load the list of the requested organisation type', async () => {
      const { service, http } = setup();
      const listResource = TestBed.runInInjectionContext(() =>
        service.createListResource('private'),
      );
      expect(listResource.value()).toEqual([]);

      await vi.runAllTimersAsync();
      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=1&pageSize=100`)
        .flush(privateDemandesAccesFixture);
      await vi.runAllTimersAsync();

      expect(listResource.value()).toEqual(privateDemandesAccesFixture.items);
    });

    it('should expose the first page before the next pages are loaded', async () => {
      const { service, http } = setup();
      const listResource = TestBed.runInInjectionContext(() =>
        service.createListResource('private'),
      );

      await vi.runAllTimersAsync();
      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=1&pageSize=100`)
        .flush({ ...privateDemandesAccesFixture, total: 6, totalPages: 2 });
      await vi.runAllTimersAsync();

      expect(listResource.value()).toHaveLength(5);
      expect(listResource.isLoading()).toBe(false);

      http
        .expectOne(`${demandesUrl}?typeOrganisation=private&page=2&pageSize=100`)
        .flush(pageOf([{ ...privateDemandesAccesFixture.items[0], id: 'priv-6' }], 2, 2));
      await vi.runAllTimersAsync();

      expect(listResource.value()).toHaveLength(6);
      expect(listResource.value().at(-1)?.id).toBe('priv-6');
    });
  });
});
