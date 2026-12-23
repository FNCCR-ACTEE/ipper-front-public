import type { Mock } from 'vitest';
import { patchState, WritableStateSource } from '@ngrx/signals';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConsommationVehiculesStore } from '@domains/consommation-vehicules/consommation-vehicules.store';
import { ConsommationVehiculesUtils } from '@domains/consommation-vehicules/consommation-vehicules.utils';
import {
  ConsommationAnnuelleValue,
  ConsommationVehicule,
  VEHICULE_ENERGY,
} from '@domains/consommation-vehicules/consommation-vehicules.models';

import { VehiculesStore } from './vehicules.store';

describe('VehiculesPageStore', () => {
  const mockConsommation = (annee: number): ConsommationVehicule => ({
    id: `conso-${annee}`,
    annee,
    opId: 'op-1',
    createdAt: '2023-01-01T00:00:00Z',
    updatedAt: '2023-01-01T00:00:00Z',
    essence: { nombreVehicules: 1, unit: 'litre', valeur: 100 },
    diesel: { nombreVehicules: 5, unit: 'litre', valeur: 300 },
    gaz: { nombreVehicules: 2, unit: 'litre', valeur: 50 },
    electrique: { nombreVehicules: 3, unit: 'kwh', valeur: 200 },
  });

  let entitiesSignal: ReturnType<typeof signal<ConsommationVehicule[]>>;
  let vehiculeStoreMock: {
    entities: ReturnType<typeof signal>;
    entityMap: ReturnType<typeof signal>;
    isLoading: ReturnType<typeof signal<boolean>>;
    addConsommation: Mock;
    editConsommation: Mock;
  };

  const setup = (entities: ConsommationVehicule[] = []) => {
    entitiesSignal = signal(entities);
    vehiculeStoreMock = {
      entities: entitiesSignal,
      entityMap: signal(Object.fromEntries(entities.map((e) => [e.id, e]))),
      isLoading: signal(false),
      addConsommation: vi.fn(),
      editConsommation: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        VehiculesStore,
        { provide: ConsommationVehiculesStore, useValue: vehiculeStoreMock },
      ],
    });

    return TestBed.inject(VehiculesStore);
  };

  describe('selectedEnergy', () => {
    it('should default to "all"', () => {
      const store = setup([]);

      expect(store.selectedEnergy()).toBe('all');
    });
  });

  describe('consommationsPerYearList', () => {
    it('should reflect the entities from ConsommationVehiculesStore', () => {
      const conso = mockConsommation(2021);
      const store = setup([conso]);

      expect(store.consommationsPerYearList()).toEqual([conso]);
    });

    it('should return empty array when no entities', () => {
      const store = setup([]);

      expect(store.consommationsPerYearList()).toEqual([]);
    });
  });

  describe('isAllDataFilled', () => {
    it('should return false when no consommations exist', () => {
      const store = setup([]);

      expect(store.isAllDataFilled()).toBe(false);
    });

    it('should return false when some years are missing', () => {
      const store = setup([mockConsommation(2021)]);

      expect(store.isAllDataFilled()).toBe(false);
    });

    it('should return true when all years are filled', () => {
      const allYears = ConsommationVehiculesUtils.consommationVehiculesYears();
      const store = setup(allYears.map((year) => mockConsommation(year)));

      expect(store.isAllDataFilled()).toBe(true);
    });
  });

  describe('emptyYears', () => {
    it('should return all accepted years when no consommations exist', () => {
      const store = setup([]);
      const expectedYears = ConsommationVehiculesUtils.consommationVehiculesYears();

      expect(store.emptyYears()).toEqual(expectedYears);
    });

    it('should exclude years that already have consommations', () => {
      const store = setup([mockConsommation(2021), mockConsommation(2022)]);
      const result = store.emptyYears();

      expect(result).not.toContain(2021);
      expect(result).not.toContain(2022);
    });

    it('should return empty array when all years are filled', () => {
      const allYears = ConsommationVehiculesUtils.consommationVehiculesYears();
      const store = setup(allYears.map((year) => mockConsommation(year)));

      expect(store.emptyYears()).toEqual([]);
    });
  });

  describe('yearSelectOptions', () => {
    it('should return all years as enabled when no consommations exist', () => {
      const store = setup([]);
      const options = store.yearSelectOptions();

      options.forEach((option) => {
        expect(option.disabled).toBe(false);
      });
    });

    it('should disable years that already have consommations', () => {
      const store = setup([mockConsommation(2021)]);
      const options = store.yearSelectOptions();
      const option2021 = options.find((o) => o.value === 2021);
      const option2022 = options.find((o) => o.value === 2022);

      expect(option2021?.disabled).toBe(true);
      expect(option2022?.disabled).toBe(false);
    });

    it('should have label matching the year as string', () => {
      const store = setup([]);
      const options = store.yearSelectOptions();

      options.forEach((option) => {
        expect(option.label).toBe(`${option.value}`);
      });
    });
  });

  describe('consumptionSeries', () => {
    it('should return all years as categories', () => {
      const totalYears = ConsommationVehiculesUtils.consommationVehiculesYears();
      const store = setup([]);
      const result = store.consumptionSeries();

      totalYears.forEach((year) => {
        expect(result.find((i) => i.category === String(year))).toBeTruthy();
      });
    });

    it('should return zeros for all years when no consommations exist', () => {
      const store = setup([]);
      const result = store.consumptionSeries();

      result.forEach((item) => {
        expect(item.barSerie).toBe(0);
        expect(item.lineSerie).toBe(0);
      });
    });

    describe('when selectedEnergy is "all"', () => {
      it('should sum essence, diesel and gaz vehicles as barSerie', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.barSerie).toBe(
          conso.essence.nombreVehicules +
            conso.diesel.nombreVehicules +
            conso.gaz.nombreVehicules,
        );
      });

      it('should sum essence, diesel and gaz values as lineSerie', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.lineSerie).toBe(
          conso.essence.valeur + conso.diesel.valeur + conso.gaz.valeur,
        );
      });

      it('should return zeros for years without data', () => {
        const store = setup([mockConsommation(2021)]);
        const result = store.consumptionSeries();
        const item2022 = result.find((i) => i.category === '2022')!;

        expect(item2022.barSerie).toBe(0);
        expect(item2022.lineSerie).toBe(0);
      });
    });

    describe('when selectedEnergy is not "all"', () => {
      it('should use electrique nombreVehicules as barSerie', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        patchState(
          store as unknown as WritableStateSource<{
            selectedEnergy: 'electrique';
          }>,
          { selectedEnergy: 'electrique' },
        );
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.barSerie).toBe(conso.electrique.nombreVehicules);
      });

      it('should use electrique valeur as lineSerie', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        patchState(
          store as unknown as WritableStateSource<{
            selectedEnergy: 'electrique';
          }>,
          { selectedEnergy: 'electrique' },
        );
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.lineSerie).toBe(conso.electrique.valeur);
      });

      it('should use essence nombreVehicules as barSerie', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        patchState(
          store as unknown as WritableStateSource<{
            selectedEnergy: 'essence';
          }>,
          { selectedEnergy: 'essence' },
        );
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.barSerie).toBe(conso.essence.nombreVehicules);
        expect(item2021.lineSerie).toBe(conso.essence.valeur);
      });

      it('should use diesel nombreVehicules as barSerie', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        patchState(
          store as unknown as WritableStateSource<{
            selectedEnergy: 'diesel';
          }>,
          { selectedEnergy: 'diesel' },
        );
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.barSerie).toBe(conso.diesel.nombreVehicules);
        expect(item2021.lineSerie).toBe(conso.diesel.valeur);
      });

      it('should use gaz nombreVehicules as barSerie for gnr', () => {
        const conso = mockConsommation(2021);
        const store = setup([conso]);
        patchState(
          store as unknown as WritableStateSource<{
            selectedEnergy: VEHICULE_ENERGY.GNR;
          }>,
          {
            selectedEnergy: VEHICULE_ENERGY.GNR,
          },
        );
        const result = store.consumptionSeries();
        const item2021 = result.find((i) => i.category === '2021')!;

        expect(item2021.barSerie).toBe(conso.gaz.nombreVehicules);
        expect(item2021.lineSerie).toBe(conso.gaz.valeur);
      });

      it('should return zeros for years without data', () => {
        const store = setup([mockConsommation(2021)]);
        patchState(
          store as unknown as WritableStateSource<{
            selectedEnergy: 'electrique';
          }>,
          { selectedEnergy: 'electrique' },
        );
        const result = store.consumptionSeries();
        const item2022 = result.find((i) => i.category === '2022')!;

        expect(item2022.barSerie).toBe(0);
        expect(item2022.lineSerie).toBe(0);
      });
    });
  });

  describe('hasNoConsommations', () => {
    it('should return true when no consommations exist', () => {
      const store = setup([]);

      expect(store.hasNoConsommations()).toBe(true);
    });

    it('should return false when consommations exist', () => {
      const store = setup([mockConsommation(2021)]);

      expect(store.hasNoConsommations()).toBe(false);
    });
  });

  describe('selectEnergy', () => {
    it('should update selectedEnergy state', () => {
      const store = setup([]);
      store.selectEnergy(VEHICULE_ENERGY.DIESEL);

      expect(store.selectedEnergy()).toBe('diesel');
    });

    it('should update consumptionSeries based on new energy', () => {
      const conso = mockConsommation(2021);
      const store = setup([conso]);
      store.selectEnergy(VEHICULE_ENERGY.ESSENCE);
      const result = store.consumptionSeries();
      const item2021 = result.find((i) => i.category === '2021')!;

      expect(item2021.barSerie).toBe(conso.essence.nombreVehicules);
      expect(item2021.lineSerie).toBe(conso.essence.valeur);
    });

    it('should update chartBarColor based on new energy', () => {
      const store = setup([]);
      store.selectEnergy(VEHICULE_ENERGY.GNR);

      expect(store.chartBarColor()).toBe('other-sage-green');
    });
  });

  describe('chartBarColor', () => {
    it('should return "other-sky-blue" when selectedEnergy is "all"', () => {
      const store = setup([]);

      expect(store.chartBarColor()).toBe('other-sky-blue');
    });

    it('should return "other-yellow" when selectedEnergy is "essence"', () => {
      const store = setup([]);
      store.selectEnergy(VEHICULE_ENERGY.ESSENCE);

      expect(store.chartBarColor()).toBe('other-yellow-green');
    });

    it('should return "other-lavender" when selectedEnergy is "diesel"', () => {
      const store = setup([]);
      store.selectEnergy(VEHICULE_ENERGY.DIESEL);

      expect(store.chartBarColor()).toBe('other-lavender');
    });

    it('should return "other-sage-green" when selectedEnergy is "gnr"', () => {
      const store = setup([]);
      store.selectEnergy(VEHICULE_ENERGY.GNR);

      expect(store.chartBarColor()).toBe('other-sage-green');
    });

    it('should return "other-mauve" when selectedEnergy is "electrique"', () => {
      const store = setup([]);
      store.selectEnergy(VEHICULE_ENERGY.ELECTRIQUE);

      expect(store.chartBarColor()).toBe('other-mauve');
    });
  });

  describe('addConsommation', () => {
    const mockEnergyGroup = { valeur: 0, unit: 'litre' as const, nombreVehicules: 0 };

    const mockPayload: ConsommationAnnuelleValue = {
      annee: 2023,
      opId: 'op-1',
      essence: { ...mockEnergyGroup },
      diesel: { ...mockEnergyGroup, valeur: 300, nombreVehicules: 5 },
      gaz: { ...mockEnergyGroup },
      electrique: { ...mockEnergyGroup, unit: 'kwh' },
    };

    it('should delegate to ConsommationVehiculesStore.addConsommation', async () => {
      const store = setup([]);
      vehiculeStoreMock.addConsommation.mockReturnValue(
        Promise.resolve({ status: 'success' }),
      );

      await store.addConsommation(mockPayload);

      expect(vehiculeStoreMock.addConsommation).toHaveBeenCalledWith(mockPayload);
    });

    it('should return the mutation result', async () => {
      const store = setup([]);
      const expectedResult = {
        status: 'success' as const,
        value: mockConsommation(2023),
      };
      vehiculeStoreMock.addConsommation.mockReturnValue(Promise.resolve(expectedResult));

      const result = await store.addConsommation(mockPayload);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('editConsommation', () => {
    const mockEnergyGroup = { valeur: 0, unit: 'litre' as const, nombreVehicules: 0 };

    const mockPayload: ConsommationAnnuelleValue = {
      id: 'conso-2023',
      annee: 2023,
      opId: 'op-1',
      essence: { ...mockEnergyGroup },
      diesel: { ...mockEnergyGroup, valeur: 300, nombreVehicules: 5 },
      gaz: { ...mockEnergyGroup },
      electrique: { ...mockEnergyGroup, unit: 'kwh' },
    };

    it('should delegate to ConsommationVehiculesStore.editConsommation', async () => {
      const store = setup([]);
      vehiculeStoreMock.editConsommation.mockReturnValue(
        Promise.resolve({ status: 'success' }),
      );

      await store.editConsommation(mockPayload);

      expect(vehiculeStoreMock.editConsommation).toHaveBeenCalledWith(mockPayload);
    });

    it('should return the mutation result', async () => {
      const store = setup([]);
      const expectedResult = {
        status: 'success' as const,
        value: mockConsommation(2023),
      };
      vehiculeStoreMock.editConsommation.mockReturnValue(Promise.resolve(expectedResult));

      const result = await store.editConsommation(mockPayload);

      expect(result).toEqual(expectedResult);
    });
  });
});
