import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConsommationVehicule } from '@domains/consommation-vehicules/consommation-vehicules.models';
import { OpStore } from '@domains/op/op.store';
import { VehiculesStore } from '@features/vehicules/vehicules.store';

import { VehiculesForm } from './vehicules.form';

describe('VehiculesForm', () => {
  let vehiculesForm: VehiculesForm;
  let selectedConsommation: WritableSignal<ConsommationVehicule | null>;

  beforeEach(() => {
    selectedConsommation = signal<ConsommationVehicule | null>(null);

    TestBed.configureTestingModule({
      providers: [
        VehiculesForm,
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        {
          provide: VehiculesStore,
          useValue: { selectedConsommation, emptyYears: signal<number[]>([0]) },
        },
      ],
    });

    vehiculesForm = TestBed.inject(VehiculesForm);
  });

  describe('initial form state', () => {
    it('should have annee set to 0', () => {
      expect(vehiculesForm.form.annee().value()).toBe(0);
    });

    it('should have energy fields for essence, diesel, gaz and electrique', () => {
      expect(vehiculesForm.form.essence).toBeDefined();
      expect(vehiculesForm.form.diesel).toBeDefined();
      expect(vehiculesForm.form.gaz).toBeDefined();
      expect(vehiculesForm.form.electrique).toBeDefined();
    });

    it('should initialize nombreVehicules to "0" for each energy', () => {
      expect(vehiculesForm.form.essence.nombreVehicules().value()).toBe('0');
      expect(vehiculesForm.form.diesel.nombreVehicules().value()).toBe('0');
      expect(vehiculesForm.form.gaz.nombreVehicules().value()).toBe('0');
      expect(vehiculesForm.form.electrique.nombreVehicules().value()).toBe('0');
    });

    it('should initialize valeur to "0" for each energy', () => {
      expect(vehiculesForm.form.essence.valeur().value()).toBe('0');
      expect(vehiculesForm.form.diesel.valeur().value()).toBe('0');
      expect(vehiculesForm.form.gaz.valeur().value()).toBe('0');
      expect(vehiculesForm.form.electrique.valeur().value()).toBe('0');
    });

    it('should set unit to "kwh" for electrique', () => {
      expect(vehiculesForm.form.electrique.unit().value()).toBe('kwh');
    });

    it('should set unit to "litre" for non-electrique energies', () => {
      expect(vehiculesForm.form.essence.unit().value()).toBe('litre');
      expect(vehiculesForm.form.diesel.unit().value()).toBe('litre');
      expect(vehiculesForm.form.gaz.unit().value()).toBe('litre');
    });
  });

  describe('updateYear', () => {
    it('should update the annee value', () => {
      vehiculesForm.updateYear(2023);

      expect(vehiculesForm.form.annee().value()).toBe(2023);
    });

    it('should allow changing the year multiple times', () => {
      vehiculesForm.updateYear(2021);
      vehiculesForm.updateYear(2022);

      expect(vehiculesForm.form.annee().value()).toBe(2022);
    });
  });

  describe('resetForm', () => {
    it('should reset essence values to "0" even when selection was already null', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, nombreVehicules: '5', valeur: '100' },
      }));

      vehiculesForm.resetForm();

      expect(vehiculesForm.form.essence.nombreVehicules().value()).toBe('0');
      expect(vehiculesForm.form.essence.valeur().value()).toBe('0');
    });

    it('should reset id to empty string when a previously selected consommation is cleared', () => {
      selectedConsommation.set({
        id: 'conso-1',
        annee: 2022,
        opId: 'op-1',
        createdAt: '2022-01-01T00:00:00Z',
        updatedAt: '2022-01-01T00:00:00Z',
        essence: { nombreVehicules: 2, unit: 'litre', valeur: 150 },
        diesel: { nombreVehicules: 3, unit: 'litre', valeur: 300 },
        gaz: { nombreVehicules: 1, unit: 'litre', valeur: 50 },
        electrique: { nombreVehicules: 4, unit: 'kwh', valeur: 200 },
      });
      expect(vehiculesForm.form.id().value()).toBe('conso-1');

      selectedConsommation.set(null);

      expect(vehiculesForm.form.id().value()).toBe('');
    });
  });

  describe('cross-validation entre valeur et nombreVehicules', () => {
    it('should make nombreVehicules invalid when valeur > 0 and nombreVehicules is empty', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, valeur: '100', nombreVehicules: '' },
      }));

      expect(vehiculesForm.form.essence.nombreVehicules().valid()).toBe(false);
    });

    it('should make nombreVehicules valid when valeur > 0 and nombreVehicules > 0', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, valeur: '100', nombreVehicules: '2' },
      }));

      expect(vehiculesForm.form.essence.nombreVehicules().valid()).toBe(true);
    });

    it('should allow nombreVehicules = 0 when valeur = 0', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, valeur: '0', nombreVehicules: '0' },
      }));

      expect(vehiculesForm.form.essence.nombreVehicules().valid()).toBe(true);
    });

    it('should make valeur invalid when nombreVehicules > 0 and valeur is empty', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, nombreVehicules: '2', valeur: '' },
      }));

      expect(vehiculesForm.form.essence.valeur().valid()).toBe(false);
    });

    it('should make valeur valid when nombreVehicules > 0 and valeur > 0', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, nombreVehicules: '2', valeur: '100' },
      }));

      expect(vehiculesForm.form.essence.valeur().valid()).toBe(true);
    });

    (['diesel', 'gaz', 'electrique'] as const).forEach((energy) => {
      it(`should apply min(1) on nombreVehicules when valeur > 0 for ${energy}`, () => {
        vehiculesForm.formModel.update((m) => ({
          ...m,
          [energy]: { ...m[energy], valeur: '100', nombreVehicules: '' },
        }));

        expect(vehiculesForm.form[energy].nombreVehicules().valid()).toBe(false);
      });

      it(`should apply min(1) on valeur when nombreVehicules > 0 for ${energy}`, () => {
        vehiculesForm.formModel.update((m) => ({
          ...m,
          [energy]: { ...m[energy], nombreVehicules: '2', valeur: '' },
        }));

        expect(vehiculesForm.form[energy].valeur().valid()).toBe(false);
      });
    });
  });

  describe('hydration via selectedConsommation', () => {
    const mockConsommation: ConsommationVehicule = {
      id: 'conso-1',
      annee: 2022,
      opId: 'op-1',
      createdAt: '2022-01-01T00:00:00Z',
      updatedAt: '2022-01-01T00:00:00Z',
      essence: { nombreVehicules: 2, unit: 'litre', valeur: 150 },
      diesel: { nombreVehicules: 3, unit: 'litre', valeur: 300 },
      gaz: { nombreVehicules: 1, unit: 'litre', valeur: 50 },
      electrique: { nombreVehicules: 4, unit: 'kwh', valeur: 200 },
    };

    beforeEach(() => {
      selectedConsommation.set(mockConsommation);
    });

    it('should set the id in the model', () => {
      expect(vehiculesForm.form.id().value()).toBe('conso-1');
    });

    it('should set annee with the consommation year', () => {
      expect(vehiculesForm.form.annee().value()).toBe(2022);
    });

    it('should set essence nombreVehicules and valeur as strings', () => {
      expect(vehiculesForm.form.essence.nombreVehicules().value()).toBe('2');
      expect(vehiculesForm.form.essence.valeur().value()).toBe('150');
    });

    it('should set diesel nombreVehicules and valeur as strings', () => {
      expect(vehiculesForm.form.diesel.nombreVehicules().value()).toBe('3');
      expect(vehiculesForm.form.diesel.valeur().value()).toBe('300');
    });

    it('should set gaz nombreVehicules and valeur as strings', () => {
      expect(vehiculesForm.form.gaz.nombreVehicules().value()).toBe('1');
      expect(vehiculesForm.form.gaz.valeur().value()).toBe('50');
    });

    it('should set electrique nombreVehicules and valeur as strings', () => {
      expect(vehiculesForm.form.electrique.nombreVehicules().value()).toBe('4');
      expect(vehiculesForm.form.electrique.valeur().value()).toBe('200');
    });
  });
});
