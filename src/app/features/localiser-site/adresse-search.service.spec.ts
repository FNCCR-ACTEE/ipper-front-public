import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdresseSearchService } from './adresse-search.service';

const GEOCODING_URL = 'https://data.geopf.fr/geocodage/completion';

describe('AdresseSearchService', () => {
  let service: AdresseSearchService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        AdresseSearchService,
      ],
    });
    service = TestBed.inject(AdresseSearchService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should expose no result instead of throwing when the search API is in error', async () => {
    service.setSearchQuery('10 rue de la Paix');
    TestBed.tick();

    http
      .expectOne((req) => req.url.startsWith(GEOCODING_URL))
      .flush(null, { status: 500, statusText: 'Server Error' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(service.searchResource.error()).toBeDefined();
    expect(service.searchResults()).toEqual([]);
  });

  it('should expose no coordinates instead of throwing when the geocoding API is in error', async () => {
    service.setGeocodeQuery('10 rue de la Paix');
    TestBed.tick();

    http
      .expectOne((req) => req.url.startsWith(GEOCODING_URL))
      .flush(null, { status: 404, statusText: 'Not Found' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(service.geocodeResource.error()).toBeDefined();
    expect(service.geocodeCoords()).toBeNull();
  });
});
