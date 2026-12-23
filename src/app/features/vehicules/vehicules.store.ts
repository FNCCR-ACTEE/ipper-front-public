import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { computed, inject } from '@angular/core';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  ConsommationAnnuelleValue,
  ConsommationVehicule,
  VEHICULE_ENERGY,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { ConsommationVehiculesStore } from '@domains/consommation-vehicules/consommation-vehicules.store';
import { ConsommationVehiculesUtils } from '@domains/consommation-vehicules/consommation-vehicules.utils';
import { OpStore } from '@domains/op/op.store';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';

interface VehiculesState {
  selectedEnergy: VEHICULE_ENERGY;
  selectedConsommationId: string | null;
}

const initialVehiculesState: VehiculesState = {
  selectedEnergy: VEHICULE_ENERGY.ALL,
  selectedConsommationId: null,
};

export const VehiculesStore = signalStore(
  withProps(() => ({
    _opStore: inject(OpStore),
    _authStore: inject(AuthenticationStore),
    _vehiculesStore: inject(ConsommationVehiculesStore),
  })),
  withState(initialVehiculesState),
  withComputed((store) => ({
    consommationsPerYearList: store._vehiculesStore.entities,
    consommationsPerYearMap: store._vehiculesStore.entityMap,
    selectedConsommation: computed(() => {
      const id = store.selectedConsommationId();
      if (!id) return null;
      return store._vehiculesStore.entityMap()[id] ?? null;
    }),
    isAllDataFilled: computed(() => {
      const consommations = store._vehiculesStore.entities();
      const numberYearsAccepted = new Date().getFullYear() - 2021;
      return consommations.length === numberYearsAccepted;
    }),
    emptyYears: computed(() => {
      const consommations = store._vehiculesStore.entities();
      const yearsAccepted = ConsommationVehiculesUtils.consommationVehiculesYears();
      const consommationYears = consommations.map((c) => c.annee);
      return yearsAccepted.filter((year) => !consommationYears.includes(year));
    }),
    yearSelectOptions: computed(() => {
      const consommations = store._vehiculesStore.entities();
      const consommationYears = consommations.map((c) => c.annee);
      const yearsAccepted = ConsommationVehiculesUtils.consommationVehiculesYears();
      return yearsAccepted.map((year) => ({
        label: `${year}`,
        value: year,
        disabled: consommationYears.includes(year),
      }));
    }),
    canWrite: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.FLOTTE_VEHICULES,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
    isLoading: store._vehiculesStore.isLoading,
  })),
  withComputed((store) => ({
    hasNoConsommations: computed(() => store._vehiculesStore.entities().length === 0),
    consumptionSeries: computed(() => {
      const selectedEnergy = store.selectedEnergy();
      const totalYears = ConsommationVehiculesUtils.consommationVehiculesYears();
      const consommations = store._vehiculesStore.entities();

      return totalYears.map((year) => {
        const consoForYear = consommations.find((c) => c.annee === year);
        if (!consoForYear) {
          return { category: String(year), barSerie: 0, lineSerie: 0 };
        }

        if (selectedEnergy === 'all') {
          return {
            category: String(year),
            barSerie:
              consoForYear.essence.nombreVehicules +
              consoForYear.diesel.nombreVehicules +
              consoForYear.gaz.nombreVehicules,
            lineSerie:
              consoForYear.essence.valeur +
              consoForYear.diesel.valeur +
              consoForYear.gaz.valeur,
          };
        }

        return {
          category: String(year),
          barSerie: consoForYear[selectedEnergy].nombreVehicules,
          lineSerie: consoForYear[selectedEnergy].valeur,
        };
      });
    }),
    chartBarColor: computed(() => {
      const selectedEnergy = store.selectedEnergy();
      switch (selectedEnergy) {
        case 'all':
          return 'other-sky-blue';

        case 'essence':
          return 'other-yellow-green';

        case 'diesel':
          return 'other-lavender';

        case 'gaz':
          return 'other-sage-green';

        default:
          return 'other-mauve';
      }
    }),
  })),
  withComputed((store) => ({
    hasData: computed(() => {
      return store
        .consumptionSeries()
        .some((series) => series.barSerie !== 0 && series.lineSerie !== 0);
    }),
  })),
  withMethods((store) => ({
    addConsommation: async (
      payload: ConsommationAnnuelleValue,
    ): Promise<MutationResult<ConsommationVehicule>> => {
      return store._vehiculesStore.addConsommation(payload);
    },
    editConsommation: async (
      payload: ConsommationAnnuelleValue,
    ): Promise<MutationResult<ConsommationVehicule>> => {
      return store._vehiculesStore.editConsommation(payload);
    },
    selectEnergy: (energy: VEHICULE_ENERGY): void => {
      return patchState(store, { selectedEnergy: energy });
    },
    selectConsommationId: (id: string | null): void => {
      return patchState(store, { selectedConsommationId: id });
    },
  })),
);
