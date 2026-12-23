import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { ApiBaseService } from '@core/services/api-base.service';
import { BatimentApiService } from './batiment.api';

describe('BatimentApiService', () => {
  const batimentsUrl = ApiBaseService.buildApiUrl('batiments');
  const sitesUrl = ApiBaseService.buildApiUrl('sites');
  const bat1 = { id: 'bat-1', siteId: 'site-1', nom: 'Batiment 1' };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    return {
      service: TestBed.inject(BatimentApiService),
      http: TestBed.inject(HttpTestingController),
    };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('createSiteBatimentsResource', () => {
    it('should load the batiments of the given site', async () => {
      const { service, http } = setup();
      const siteId = signal<string | undefined>('site-1');
      const batiments = TestBed.runInInjectionContext(() =>
        service.createSiteBatimentsResource(siteId),
      );

      TestBed.tick();
      http.expectOne(`${batimentsUrl}?siteId=site-1`).flush({ total: 1, items: [bat1] });
      await TestBed.inject(ApplicationRef).whenStable();

      expect(batiments.value()).toEqual({ id: 'site-1', batiments: [bat1] });
    });

    it('should stay idle while no site is selected', () => {
      const { service, http } = setup();
      const batiments = TestBed.runInInjectionContext(() =>
        service.createSiteBatimentsResource(() => undefined),
      );

      TestBed.tick();
      http.expectNone(() => true);

      expect(batiments.value()).toBeUndefined();
    });
  });

  describe('createAllBatimentsResource', () => {
    it('should load the sites of the op with their batiments and without emprises', async () => {
      const { service, http } = setup();
      const allBatiments = TestBed.runInInjectionContext(() =>
        service.createAllBatimentsResource(() => 'op-1'),
      );

      TestBed.tick();
      http
        .expectOne(`${sitesUrl}?opId=op-1&withBatiments=true&includeEmprises=false`)
        .flush({ total: 1, items: [{ id: 'site-1', nom: 'Site 1', batiments: [bat1] }] });
      await TestBed.inject(ApplicationRef).whenStable();

      expect(allBatiments.value()).toEqual([{ id: 'site-1', batiments: [bat1] }]);
    });

    it('should ignore sites answered without a batiments array', async () => {
      const { service, http } = setup();
      const allBatiments = TestBed.runInInjectionContext(() =>
        service.createAllBatimentsResource(() => 'op-1'),
      );

      TestBed.tick();
      http
        .expectOne(`${sitesUrl}?opId=op-1&withBatiments=true&includeEmprises=false`)
        .flush({
          total: 2,
          items: [
            { id: 'site-1', nom: 'Sans bâtiments' },
            { id: 'site-2', batiments: [bat1] },
          ],
        });
      await TestBed.inject(ApplicationRef).whenStable();

      expect(allBatiments.value()).toEqual([{ id: 'site-2', batiments: [bat1] }]);
    });

    it('should stay idle while no op is requested', () => {
      const { service, http } = setup();
      const allBatiments = TestBed.runInInjectionContext(() =>
        service.createAllBatimentsResource(() => undefined),
      );

      TestBed.tick();
      http.expectNone(() => true);

      expect(allBatiments.value()).toBeUndefined();
    });
  });

  describe('updateBatiment', () => {
    it('should build a PATCH request on the batiment', () => {
      const { service } = setup();

      const request = service.updateBatiment({ id: 'bat-1', nom: 'Mairie' });

      expect(request.url).toBe(ApiBaseService.buildApiUrl('batiments/bat-1'));
      expect(request.method).toBe('PATCH');
      expect(request.body).toEqual({ id: 'bat-1', nom: 'Mairie' });
    });
  });
});
