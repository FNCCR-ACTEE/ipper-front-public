import type { Mock } from 'vitest';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  ConsommationVehicule,
  EnergyConsommation,
  VEHICULE_ENERGY,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { ModalService } from '@shared/components/modal/modal.service';
import { VehiculesStore } from '@features/vehicules/vehicules.store';
import { VehiculesForm } from '@features/vehicules/vehicules.form';
import { OpStore } from '@domains/op/op.store';
import { AddConsommationVehiculeModalComponent } from '@features/vehicules/modals/add-consommation-vehicule-modal/add-consommation-vehicule-modal.component';
import { EditConsommationVehiculeModalComponent } from '@features/vehicules/modals/edit-consommation-vehicule-modal/edit-consommation-vehicule-modal.component';

import { VehiculesFacade } from './vehicules.facade';

describe('VehiculeFacade', () => {
  let facade: VehiculesFacade;
  let vehiculesForm: VehiculesForm;
  let consommationsPerYearMap: WritableSignal<Record<string, ConsommationVehicule>>;
  let selectedConsommation: WritableSignal<ConsommationVehicule | null>;
  let vehiculesStoreMock: {
    isAllDataFilled: ReturnType<typeof signal>;
    emptyYears: ReturnType<typeof signal>;
    yearSelectOptions: ReturnType<typeof signal>;
    consommationsPerYearList: ReturnType<typeof signal>;
    consommationsPerYearMap: WritableSignal<Record<string, ConsommationVehicule>>;
    selectedConsommation: WritableSignal<ConsommationVehicule | null>;
    selectedEnergy: ReturnType<typeof signal<VEHICULE_ENERGY>>;
    consumptionSeries: ReturnType<typeof signal>;
    hasNoConsommations: ReturnType<typeof signal>;
    chartBarColor: ReturnType<typeof signal>;
    isLoading: ReturnType<typeof signal<boolean>>;
    canWrite: ReturnType<typeof signal<boolean>>;
    hasData: ReturnType<typeof signal<boolean>>;
    addConsommation: Mock;
    editConsommation: Mock;
    selectEnergy: Mock;
    selectConsommationId: Mock;
  };
  let modalServiceMock: { open: Mock; close: Mock; data: WritableSignal<undefined> };
  let notificationMock: { success: Mock; error: Mock };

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
    consommationsPerYearMap = signal({});
    selectedConsommation = signal<ConsommationVehicule | null>(null);
    vehiculesStoreMock = {
      isAllDataFilled: signal(false),
      emptyYears: signal([2021, 2022, 2023]),
      yearSelectOptions: signal([
        { label: '2021', value: 2021, disabled: false },
        { label: '2022', value: 2022, disabled: false },
      ]),
      consommationsPerYearList: signal([]),
      consommationsPerYearMap,
      selectedConsommation,
      selectedEnergy: signal<VEHICULE_ENERGY>(VEHICULE_ENERGY.ALL),
      consumptionSeries: signal([]),
      hasNoConsommations: signal(true),
      chartBarColor: signal('other-sky-blue'),
      isLoading: signal(false),
      canWrite: signal(true),
      hasData: signal(false),
      addConsommation: vi.fn(),
      editConsommation: vi.fn(),
      selectEnergy: vi.fn(),
      selectConsommationId: vi.fn().mockImplementation((id: string | null) => {
        if (id == null) {
          selectedConsommation.set(null);
          return;
        }
        selectedConsommation.set(consommationsPerYearMap()[id] ?? null);
      }),
    };

    modalServiceMock = {
      open: vi.fn().mockName('ModalService.open'),
      close: vi.fn().mockName('ModalService.close'),
      data: signal(undefined),
    };
    modalServiceMock.open.mockReturnValue(Promise.resolve(undefined));

    notificationMock = {
      success: vi.fn().mockName('NotificationService.success'),
      error: vi.fn().mockName('NotificationService.error'),
    };

    TestBed.configureTestingModule({
      providers: [
        VehiculesFacade,
        VehiculesForm,
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        { provide: VehiculesStore, useValue: vehiculesStoreMock },
        { provide: ModalService, useValue: modalServiceMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });

    vehiculesForm = TestBed.inject(VehiculesForm);
    facade = TestBed.inject(VehiculesFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('exposed properties', () => {
    it('should expose isAllDataFilled from store', () => {
      expect(facade.isAllDataFilled()).toBe(false);
    });

    it('should expose emptyYears from store', () => {
      expect(facade.emptyYears()).toEqual([2021, 2022, 2023]);
    });

    it('should expose consommationVehiculesForm from VehiculesForm', () => {
      expect(facade.consommationVehiculesForm).toBe(vehiculesForm.form);
    });

    it('should expose yearSelectOptions from store', () => {
      expect(facade.yearSelectOptions()).toEqual([
        { label: '2021', value: 2021, disabled: false },
        { label: '2022', value: 2022, disabled: false },
      ]);
    });

    it('should expose consommationsPerYearList from store', () => {
      expect(facade.consommationsPerYearList()).toEqual([]);
    });

    it('should expose selectedEnergy from store', () => {
      expect(facade.selectedEnergy()).toBe('all');
    });

    it('should expose consumptionSeries from store', () => {
      expect(facade.consumptionSeries()).toEqual([]);
    });

    it('should expose hasNoConsommations from store', () => {
      expect(facade.hasNoConsommations()).toBe(true);
    });

    it('should show the empty state when loading is done and there is no data', () => {
      expect(facade.showEmptyState()).toBe(true);
    });

    it('should hide the empty state while data is loading', () => {
      vehiculesStoreMock.isLoading.set(true);

      expect(facade.showEmptyState()).toBe(false);
    });

    it('should expose chartBarColor from store', () => {
      expect(facade.chartBarColor()).toBe('other-sky-blue');
    });
  });

  describe('openAddConsommation', () => {
    it('should open the modal with correct parameters', () => {
      facade.openAddConsommation();

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'open',
          component: AddConsommationVehiculeModalComponent,
          title: 'Renseigner des données',
          size: 'large',
        }),
      );
    });

    it('should reset the form to empty values even when selection was already null', () => {
      vehiculesForm.formModel.update((m) => ({
        ...m,
        essence: { ...m.essence, nombreVehicules: '5', valeur: '100' },
      }));

      facade.openAddConsommation();

      expect(vehiculesForm.form.essence.nombreVehicules().value()).toBe('0');
      expect(vehiculesForm.form.essence.valeur().value()).toBe('0');
    });
  });

  describe('openEditConsommation', () => {
    it('should select the consommation id on the store', () => {
      consommationsPerYearMap.set({ 'conso-1': mockConsommation });

      facade.openEditConsommation('conso-1');

      expect(vehiculesStoreMock.selectConsommationId).toHaveBeenCalledWith('conso-1');
    });

    it('should open the edit modal with correct parameters', () => {
      consommationsPerYearMap.set({ 'conso-1': mockConsommation });

      facade.openEditConsommation('conso-1');

      expect(modalServiceMock.open).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'open',
          component: EditConsommationVehiculeModalComponent,
          title: 'Modifier des données',
          size: 'large',
        }),
      );
    });
  });

  describe('closeAddConsommationModal', () => {
    it('should close the modal', () => {
      facade.closeSaveConsommationModal();

      expect(modalServiceMock.close).toHaveBeenCalled();
    });
  });

  describe('saveConsommation', () => {
    beforeEach(() => {
      // Set up valid form data so submit() will execute the callback
      vehiculesForm.formModel.update((m) => ({
        ...m,
        annee: 2021,
        essence: { valeur: '100', unit: 'litre', nombreVehicules: '2' },
        diesel: { valeur: '0', unit: 'litre', nombreVehicules: '0' },
        gaz: { valeur: '0', unit: 'litre', nombreVehicules: '0' },
        electrique: { valeur: '0', unit: 'kwh', nombreVehicules: '0' },
      }));
    });

    describe('when edit is false (default)', () => {
      it('should call store addConsommation with converted payload', async () => {
        vehiculesStoreMock.addConsommation.mockReturnValue(
          Promise.resolve({ status: 'success' }),
        );

        await facade.saveConsommation();

        expect(vehiculesStoreMock.addConsommation).toHaveBeenCalledWith(
          expect.objectContaining({
            annee: 2021,
            opId: 'op-1',
            essence: { valeur: 100, unit: 'litre', nombreVehicules: 2 },
          }),
        );
      });

      it('should show success notification and close modal on success', async () => {
        vehiculesStoreMock.addConsommation.mockReturnValue(
          Promise.resolve({ status: 'success' }),
        );

        await facade.saveConsommation();

        expect(notificationMock.success).toHaveBeenCalledWith({
          description: `Vos consommations de véhicules pour l'année 2021 a bien été enregistré.`,
        });
        expect(modalServiceMock.close).toHaveBeenCalled();
      });

      it('should show error notification on error', async () => {
        vehiculesStoreMock.addConsommation.mockReturnValue(
          Promise.resolve({ status: 'error' }),
        );

        await facade.saveConsommation();

        expect(notificationMock.error).toHaveBeenCalledWith({
          description: "Un erreur est survenue à l'enregistrement de vos consommations.",
        });
      });
    });

    describe('when edit is true', () => {
      it('should call store editConsommation', async () => {
        vehiculesStoreMock.editConsommation.mockReturnValue(
          Promise.resolve({ status: 'success' }),
        );

        await facade.saveConsommation(true);

        expect(vehiculesStoreMock.editConsommation).toHaveBeenCalled();
      });
    });
  });

  describe('selectEnergy', () => {
    it('should delegate to store selectEnergy', () => {
      facade.selectEnergy(VEHICULE_ENERGY.DIESEL);

      expect(vehiculesStoreMock.selectEnergy).toHaveBeenCalledWith('diesel');
    });
  });

  describe('hasValueForEnergy', () => {
    it('should return false when consommation is undefined', () => {
      expect(facade.hasValueForEnergy(undefined)).toBe(false);
    });

    it('should return true when nombreVehicules is 0 but valeur > 0', () => {
      const energy: EnergyConsommation = {
        nombreVehicules: 0,
        unit: 'litre',
        valeur: 100,
      };

      expect(facade.hasValueForEnergy(energy)).toBe(true);
    });

    it('should return true when valeur is 0 but nombreVehicules > 0', () => {
      const energy: EnergyConsommation = {
        nombreVehicules: 3,
        unit: 'litre',
        valeur: 0,
      };

      expect(facade.hasValueForEnergy(energy)).toBe(true);
    });

    it('should return true when both nombreVehicules and valeur are greater than 0', () => {
      const energy: EnergyConsommation = {
        nombreVehicules: 3,
        unit: 'litre',
        valeur: 100,
      };

      expect(facade.hasValueForEnergy(energy)).toBe(true);
    });
  });
});
