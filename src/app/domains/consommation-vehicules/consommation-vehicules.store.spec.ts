import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';

import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import {
  ConsommationAnnuelleValue,
  ConsommationVehicule,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { ConsommationVehiculesStore } from './consommation-vehicules.store';
import { ConsommationVehiculesApiService } from './consommation-vehicules.api';

describe('ConsommationVehiculesStore', () => {
  const mockConsommation: ConsommationVehicule = {
    id: 'conso-1',
    annee: 2023,
    opId: 'op-1',
    createdAt: '2023-01-01T00:00:00Z',
    updatedAt: '2023-01-01T00:00:00Z',
    essence: { nombreVehicules: 0, unit: 'litre', valeur: 0 },
    diesel: { nombreVehicules: 5, unit: 'litre', valeur: 300 },
    gaz: { nombreVehicules: 0, unit: 'litre', valeur: 0 },
    electrique: { nombreVehicules: 0, unit: 'kwh', valeur: 0 },
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: OpStore,
          useValue: { selectedOpId: signal('op-1') },
        },
      ],
    });

    const store = TestBed.inject(ConsommationVehiculesStore);
    const httpTesting = TestBed.inject(HttpTestingController);

    return { store, httpTesting };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('addConsommation', () => {
    const mockEnergyGroup = { valeur: 0, unit: 'litre' as const, nombreVehicules: 0 };

    const payload: ConsommationAnnuelleValue = {
      annee: 2023,
      opId: 'op-1',
      essence: { ...mockEnergyGroup },
      diesel: { ...mockEnergyGroup, valeur: 300, nombreVehicules: 5 },
      gaz: { ...mockEnergyGroup },
      electrique: { ...mockEnergyGroup, unit: 'kwh' },
    };

    it('should send a POST request with the payload', () => {
      const { store, httpTesting } = setup();

      store.addConsommation(payload);

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('consommations-vehicules'),
      );
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush(mockConsommation);
    });

    it('should call reload on the vehiculeListResource after success', () => {
      const { store, httpTesting } = setup();
      const consommationVehiculesApiService = TestBed.inject(
        ConsommationVehiculesApiService,
      );
      vi.spyOn(
        consommationVehiculesApiService.consommationVehiculeListResource,
        'reload',
      );

      store.addConsommation(payload);

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl('consommations-vehicules'),
      );
      req.flush(mockConsommation);

      expect(
        consommationVehiculesApiService.consommationVehiculeListResource.reload,
      ).toHaveBeenCalled();
    });
  });

  describe('editConsommation', () => {
    const mockEnergyGroup = { valeur: 0, unit: 'litre' as const, nombreVehicules: 0 };

    const payload: ConsommationAnnuelleValue = {
      id: 'conso-1',
      annee: 2023,
      opId: 'op-1',
      essence: { ...mockEnergyGroup },
      diesel: { ...mockEnergyGroup, valeur: 300, nombreVehicules: 5 },
      gaz: { ...mockEnergyGroup },
      electrique: { ...mockEnergyGroup, unit: 'kwh' },
    };

    it('should send a PATCH request with the payload', () => {
      const { store, httpTesting } = setup();

      store.editConsommation(payload);

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl(`consommations-vehicules/${payload.id}`),
      );
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(payload);
      req.flush(mockConsommation);
    });

    it('should call reload on the vehiculeListResource after success', () => {
      const { store, httpTesting } = setup();
      const consommationVehiculesApiService = TestBed.inject(
        ConsommationVehiculesApiService,
      );
      vi.spyOn(
        consommationVehiculesApiService.consommationVehiculeListResource,
        'reload',
      );

      store.editConsommation(payload);

      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl(`consommations-vehicules/${payload.id}`),
      );
      req.flush(mockConsommation);

      expect(
        consommationVehiculesApiService.consommationVehiculeListResource.reload,
      ).toHaveBeenCalled();
    });
  });
});
