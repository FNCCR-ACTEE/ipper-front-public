import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  DefinitionParcelleAutoComplete,
  AdresseResponse,
} from './definition-parcelle.autocomplete';

describe('DefinitionParcelleAutoComplete', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  let service: DefinitionParcelleAutoComplete;
  let httpTesting: HttpTestingController;

  const mockAdresseResponse: AdresseResponse[] = [
    {
      country: 'France',
      city: 'Paris',
      x: 2.3488,
      y: 48.8534,
      zipcode: '75001',
      street: 'Rue de Rivoli',
      classification: 1,
      kind: 'street',
      fulltext: '1 Rue de Rivoli, 75001 Paris',
    },
    {
      country: 'France',
      city: 'Paris',
      x: 2.3522,
      y: 48.8566,
      zipcode: '75004',
      street: 'Rue de Rivoli',
      classification: 1,
      kind: 'street',
      fulltext: '10 Rue de Rivoli, 75004 Paris',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        DefinitionParcelleAutoComplete,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(DefinitionParcelleAutoComplete);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initial state', () => {
    it('should have adresseFound set to false', () => {
      expect(service.adresseFound()).toBe(false);
    });

    it('should have searchQuery initialized as empty FormControl', () => {
      expect(service.searchQuery.value).toBe('');
    });

    it('should have searchResult initialized as empty array', () => {
      expect(service.searchResult()).toEqual([]);
    });
  });

  describe('searchQuery valueChanges', () => {
    it('should not make API call when query is null', async () => {
      service.searchQuery.setValue(null);
      await vi.runAllTimersAsync();

      httpTesting.expectNone('https://data.geopf.fr/geocodage/completion');
      expect(service.searchResult()).toEqual([]);
    });

    it('should not make API call when query is undefined', async () => {
      service.searchQuery.setValue(undefined as unknown as string);
      await vi.runAllTimersAsync();

      httpTesting.expectNone('https://data.geopf.fr/geocodage/completion');
      expect(service.searchResult()).toEqual([]);
    });

    it('should not make API call when query is empty string', async () => {
      service.searchQuery.setValue('');
      await vi.runAllTimersAsync();

      httpTesting.expectNone('https://data.geopf.fr/geocodage/completion');
      expect(service.searchResult()).toEqual([]);
    });

    it('should not make API call when query length is 3 or less', async () => {
      service.searchQuery.setValue('Par');
      await vi.runAllTimersAsync();

      httpTesting.expectNone('https://data.geopf.fr/geocodage/completion');
      expect(service.searchResult()).toEqual([]);
    });

    it('should make API call when query length is greater than 3', async () => {
      service.searchQuery.setValue('Paris');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) =>
          request.url === 'https://data.geopf.fr/geocodage/completion' &&
          request.params.get('text') === 'Paris',
      );
      expect(req.request.method).toBe('GET');
      req.flush({ results: mockAdresseResponse });
      await vi.runAllTimersAsync();

      expect(service.searchResult()).toEqual(mockAdresseResponse);
    });

    it('should pass correct query parameter to API', async () => {
      const query = 'Rue de Rivoli';
      service.searchQuery.setValue(query);
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) =>
          request.url === 'https://data.geopf.fr/geocodage/completion' &&
          request.params.get('text') === query,
      );
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('text')).toBe(query);
      req.flush({ results: mockAdresseResponse });
      await vi.runAllTimersAsync();
    });

    it('should update searchResult with API response', async () => {
      service.searchQuery.setValue('Paris');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      req.flush({ results: mockAdresseResponse });
      await vi.runAllTimersAsync();

      expect(service.searchResult()).toEqual(mockAdresseResponse);
      expect(service.searchResult().length).toBe(2);
    });

    it('should handle empty results from API', async () => {
      service.searchQuery.setValue('NonExistentAddress');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      req.flush({ results: [] });
      await vi.runAllTimersAsync();

      expect(service.searchResult()).toEqual([]);
    });

    it('should set adresseFound to false even when making API call', async () => {
      service.adresseFound.set(true);
      expect(service.adresseFound()).toBe(true);

      service.searchQuery.setValue('Paris');
      await vi.runAllTimersAsync();

      expect(service.adresseFound()).toBe(false);
      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      req.flush({ results: mockAdresseResponse });
      await vi.runAllTimersAsync();
    });
  });

  describe('setAdresseFound', () => {
    it('should set adresseFound to true', () => {
      expect(service.adresseFound()).toBe(false);

      service.setAdresseFound();

      expect(service.adresseFound()).toBe(true);
    });

    it('should keep adresseFound true if called multiple times', () => {
      service.setAdresseFound();
      expect(service.adresseFound()).toBe(true);

      service.setAdresseFound();
      expect(service.adresseFound()).toBe(true);
    });

    it('should set adresseFound to true even if it was already true', () => {
      service.adresseFound.set(true);
      expect(service.adresseFound()).toBe(true);

      service.setAdresseFound();
      expect(service.adresseFound()).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle API errors gracefully', async () => {
      service.searchQuery.setValue('Paris');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );

      req.flush('Server error', {
        status: 500,
        statusText: 'Internal Server Error',
      });
      await vi.runAllTimersAsync();

      // The error is caught by the observable, searchResult remains empty
      expect(service.searchResult()).toEqual([]);
    });

    it('should handle network errors', async () => {
      service.searchQuery.setValue('Paris');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );

      req.error(new ProgressEvent('Network error'));
      await vi.runAllTimersAsync();

      // The error is caught by the observable, searchResult remains empty
      expect(service.searchResult()).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('should handle query with exactly 4 characters', async () => {
      service.searchQuery.setValue('Lyon');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) =>
          request.url === 'https://data.geopf.fr/geocodage/completion' &&
          request.params.get('text') === 'Lyon',
      );
      expect(req.request.method).toBe('GET');
      req.flush({ results: [] });
      await vi.runAllTimersAsync();
    });

    it('should handle special characters in query', async () => {
      const specialQuery = "Rue de l'Église";
      service.searchQuery.setValue(specialQuery);
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) =>
          request.url === 'https://data.geopf.fr/geocodage/completion' &&
          request.params.get('text') === specialQuery,
      );
      expect(req.request.params.get('text')).toBe(specialQuery);
      req.flush({ results: [] });
      await vi.runAllTimersAsync();
    });

    it('should handle query with whitespace', async () => {
      const queryWithSpaces = '  Paris  ';
      service.searchQuery.setValue(queryWithSpaces);
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      expect(req.request.params.get('text')).toBe(queryWithSpaces);
      req.flush({ results: [] });
      await vi.runAllTimersAsync();
    });

    it('should handle query with numbers', async () => {
      service.searchQuery.setValue('75001');
      await vi.runAllTimersAsync();

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      req.flush({ results: mockAdresseResponse });
      await vi.runAllTimersAsync();

      expect(service.searchResult()).toEqual(mockAdresseResponse);
    });
  });

  describe('integration tests', () => {
    it('should handle complete user workflow: search, find, select', async () => {
      // User types a query
      expect(service.adresseFound()).toBe(false);
      service.searchQuery.setValue('Paris');
      await vi.runAllTimersAsync();

      // API returns results
      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      req.flush({ results: mockAdresseResponse });
      await vi.runAllTimersAsync();

      // Results are displayed
      expect(service.searchResult()).toEqual(mockAdresseResponse);
      expect(service.adresseFound()).toBe(false);

      // User selects an address
      service.setAdresseFound();
      expect(service.adresseFound()).toBe(true);
    });

    it('should reset adresseFound when user modifies search after selection', async () => {
      // User selects an address
      service.setAdresseFound();
      expect(service.adresseFound()).toBe(true);

      // User modifies the search
      service.searchQuery.setValue('Marseille');
      await vi.runAllTimersAsync();

      // adresseFound should be reset
      expect(service.adresseFound()).toBe(false);

      const req = httpTesting.expectOne(
        (request) => request.url === 'https://data.geopf.fr/geocodage/completion',
      );
      req.flush({ results: [] });
      await vi.runAllTimersAsync();
    });
  });
});
