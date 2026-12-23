import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { ApplicationRef, ErrorHandler, signal } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { KpisApiService } from './kpis.api';
import { KpisStore } from './kpis.store';

describe('KpisSignalStore', () => {
  const handleError = vi.fn().mockName('ErrorHandler.handleError');

  const setup = (selectedOpId: string | null = null) => {
    handleError.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: ErrorHandler, useValue: { handleError } },
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null) },
        },
        {
          provide: OpStore,
          useValue: { selectedOpId: signal(selectedOpId) },
        },
      ],
    });

    const store = TestBed.inject(KpisStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have surfacePlancherTotale set to 0', () => {
      const { store } = setup();

      expect(store.surfacePlancherTotale()).toBe(0);
    });

    it('should have nombreSites set to 0', () => {
      const { store } = setup();

      expect(store.nombreSites()).toBe(0);
    });

    it('should have nombrePdl set to 0', () => {
      const { store } = setup();

      expect(store.nombrePdl()).toBe(0);
    });

    it('should have hasBatimentsSansSurface set to false', () => {
      const { store } = setup();

      expect(store.hasBatimentsSansSurface()).toBe(false);
    });
  });

  describe('API in error', () => {
    it('should keep the initial KPIs instead of throwing', async () => {
      const { store, httpTesting } = setup('op-1');
      TestBed.tick();

      httpTesting
        .expectOne((req) => req.url.includes('kpis'))
        .flush(null, { status: 404, statusText: 'Not Found' });
      await TestBed.inject(ApplicationRef).whenStable();

      TestBed.tick();

      expect(handleError).not.toHaveBeenCalled();
      expect(store.nombreSites()).toBe(0);
    });

    it('should reset the KPIs when a reload fails after a success', async () => {
      const { store, httpTesting } = setup('op-1');
      const appRef = TestBed.inject(ApplicationRef);
      TestBed.tick();

      httpTesting
        .expectOne((req) => req.url.includes('kpis'))
        .flush({
          surfacePlancherTotale: 1200,
          nombreSites: 3,
          nombrePdl: 5,
          hasBatimentsSansSurface: true,
        });
      await appRef.whenStable();
      TestBed.tick();
      expect(store.nombreSites()).toBe(3);

      TestBed.inject(KpisApiService).kpisResource.reload();
      TestBed.tick();
      httpTesting
        .expectOne((req) => req.url.includes('kpis'))
        .flush(null, { status: 500, statusText: 'Server Error' });
      await appRef.whenStable();
      TestBed.tick();

      expect(handleError).not.toHaveBeenCalled();
      expect(store.nombreSites()).toBe(0);
      expect(store.hasBatimentsSansSurface()).toBe(false);
    });
  });
});
