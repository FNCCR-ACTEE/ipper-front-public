import { TestBed } from '@angular/core/testing';
import { LOCALE_ID, signal } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { KpisStore } from '@domains/kpis/kpis.store';
import { DashboardKpisStore } from './dashboard-kpis.store';

registerLocaleData(localeFr);

describe('DashboardKpisStore', () => {
  const createKpisStoreMock = (values: {
    surfacePlancherTotale: number;
    nombreSites: number;
    nombrePdl: number;
  }) => ({
    surfacePlancherTotale: signal(values.surfacePlancherTotale),
    nombreSites: signal(values.nombreSites),
    nombrePdl: signal(values.nombrePdl),
    hasBatimentsSansSurface: signal(false),
    loadKpis: vi.fn(),
  });

  const setup = (
    kpiValues = { surfacePlancherTotale: 0, nombreSites: 0, nombrePdl: 0 },
    locale = 'fr-FR',
  ) => {
    const kpisStoreMock = createKpisStoreMock(kpiValues);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: KpisStore, useValue: kpisStoreMock },
        { provide: LOCALE_ID, useValue: locale },
      ],
    });

    const store = TestBed.inject(DashboardKpisStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, kpisStoreMock, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('initial state', () => {
    it('should have initial kpis values at 0', () => {
      const { store } = setup();

      expect(store.surfacePlancherTotale()).toBe(0);
      expect(store.nombreSites()).toBe(0);
      expect(store.nombrePdl()).toBe(0);
    });
  });

  describe('getKpis', () => {
    it('should return formatted kpis with zero values', () => {
      const { store } = setup();

      const kpis = store.getKpis();

      expect(kpis.surfacePlancherTotale).toBe('0');
      expect(kpis.nombreSites).toBe('0');
      expect(kpis.nombrePdl).toBe('0');
    });

    it('should format large numbers with French locale separators', () => {
      const { store } = setup({
        surfacePlancherTotale: 1234567,
        nombreSites: 42000,
        nombrePdl: 150,
      });

      const kpis = store.getKpis();

      // French locale uses narrow no-break space (U+202F) as thousand separator
      expect(kpis.surfacePlancherTotale).toBe('1\u202f234\u202f567');
      expect(kpis.nombreSites).toBe('42\u202f000');
      expect(kpis.nombrePdl).toBe('150');
    });

    it('should return all three kpi properties', () => {
      const { store } = setup({
        surfacePlancherTotale: 100,
        nombreSites: 50,
        nombrePdl: 25,
      });

      const kpis = store.getKpis();

      expect(kpis).toEqual({
        surfacePlancherTotale: '100',
        nombreSites: '50',
        nombrePdl: '25',
      });
    });
  });
});
