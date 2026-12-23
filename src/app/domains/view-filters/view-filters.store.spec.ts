import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { ViewFiltersStore } from './view-filters.store';
import { ViewFilters } from './view-filters.model';

describe('ViewFiltersSignalStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mockFilter1: ViewFilters = {
    id: 'filter-1',
    name: 'Filtre A',
    icon: 'icon-a',
    opId: 'op-1',
    filters: { filters: [], sort: [] },
  };

  const mockFilter2: ViewFilters = {
    id: 'filter-2',
    name: 'Filtre B',
    icon: 'icon-b',
    opId: 'op-1',
    filters: { filters: [], sort: [] },
  };

  const setup = (withOpId = false) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null) },
        },
      ],
    });

    const store = TestBed.inject(ViewFiltersStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    if (withOpId) {
      const opStore = TestBed.inject(OpStore);
      opStore.setSelectedOp('op-1');
    }

    return { store, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have empty entities', () => {
      const { store } = setup();

      expect(store.entities()).toEqual([]);
    });

    it('should have an empty entityMap', () => {
      const { store } = setup();

      expect(store.entityMap()).toEqual({});
    });
  });

  describe('create', () => {
    it('should send a POST request with id set to undefined', async () => {
      const { store, httpTesting } = setup();

      store.create(mockFilter1);

      const req = httpTesting.expectOne(ApiBaseService.buildApiUrl('user-view-filters'));
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ ...mockFilter1, id: undefined });
      req.flush(mockFilter1);
      await vi.runAllTimersAsync();
    });

    it('should trigger a reload on success', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();

      store.create(mockFilter1);
      await vi.runAllTimersAsync();

      const createReq = httpTesting.expectOne(
        (request) =>
          request.url === ApiBaseService.buildApiUrl('user-view-filters') &&
          request.method === 'POST',
      );
      createReq.flush(mockFilter1);
      await vi.runAllTimersAsync();

      const reloadReq = httpTesting.expectOne(
        (request) =>
          request.url.startsWith(ApiBaseService.buildApiUrl('user-view-filters')) &&
          request.method === 'GET',
      );
      reloadReq.flush([mockFilter1]);
      await vi.runAllTimersAsync();
    });

    it('should return the created filter', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();

      // Flush initial resource load triggered by setting opId
      const initialReq = httpTesting.expectOne(
        (request) =>
          request.url.startsWith(ApiBaseService.buildApiUrl('user-view-filters')) &&
          request.method === 'GET',
      );
      initialReq.flush([]);
      await vi.runAllTimersAsync();

      let result: unknown;
      store.create(mockFilter1).then((r) => (result = r));
      await vi.runAllTimersAsync();

      const createReq = httpTesting.expectOne(
        (request) =>
          request.url === ApiBaseService.buildApiUrl('user-view-filters') &&
          request.method === 'POST',
      );
      createReq.flush(mockFilter1);
      await vi.runAllTimersAsync();

      const reloadReq = httpTesting.expectOne(
        (request) =>
          request.url.startsWith(ApiBaseService.buildApiUrl('user-view-filters')) &&
          request.method === 'GET',
      );
      reloadReq.flush([mockFilter1]);
      await vi.runAllTimersAsync();

      expect(result).toEqual({ status: 'success', value: mockFilter1 });
    });
  });

  describe('update', () => {
    it('should send a PATCH request with the filter data', async () => {
      const { store, httpTesting } = setup();

      const updated = { ...mockFilter1, name: 'Filtre Renamed' };
      store.update(updated);

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-view-filters/filter-1'),
      );
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(updated);
      req.flush(updated);
      await vi.runAllTimersAsync();
    });

    it('should trigger a reload on success', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();

      const updated = { ...mockFilter1, name: 'Filtre Renamed' };
      store.update(updated);
      await vi.runAllTimersAsync();

      const updateReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-view-filters/filter-1'),
      );
      updateReq.flush(updated);
      await vi.runAllTimersAsync();

      const reloadReq = httpTesting.expectOne(
        (request) =>
          request.url.startsWith(ApiBaseService.buildApiUrl('user-view-filters')) &&
          request.method === 'GET',
      );
      reloadReq.flush([updated]);
      await vi.runAllTimersAsync();
    });
  });

  describe('delete', () => {
    it('should send a DELETE request for the given id', async () => {
      const { store, httpTesting } = setup();

      store.delete('filter-1');

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-view-filters/filter-1'),
      );
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
      await vi.runAllTimersAsync();
    });

    it('should trigger a reload on success', async () => {
      const { store, httpTesting } = setup(true);
      await vi.runAllTimersAsync();

      store.delete('filter-1');
      await vi.runAllTimersAsync();

      const deleteReq = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('user-view-filters/filter-1'),
      );
      deleteReq.flush(null);
      await vi.runAllTimersAsync();

      const reloadReq = httpTesting.expectOne(
        (request) =>
          request.url.startsWith(ApiBaseService.buildApiUrl('user-view-filters')) &&
          request.method === 'GET',
      );
      reloadReq.flush([mockFilter2]);
      await vi.runAllTimersAsync();
    });
  });
});
