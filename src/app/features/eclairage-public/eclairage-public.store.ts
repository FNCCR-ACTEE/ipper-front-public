import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { computed, inject } from '@angular/core';
import {
  ConsommationAnnuelleValue,
  ConsommationEclairagePublic,
} from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { ConsommationEclairagePublicStore } from '@domains/consommation-eclairage-public/consommation-eclairage-public.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { isEclairagePublic } from '@domains/pdls/pdls.utils';
import { ConsommationEclairagePublicUtils } from '@domains/consommation-eclairage-public/consommation-eclairage-public.utils';
import {
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';

interface EclairagePublicState {
  _placeholder: boolean;
}

const initialEclairagePublicState: EclairagePublicState = {
  _placeholder: false,
};

export const EclairagePublicStore = signalStore(
  withProps(() => ({
    _authStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
    _eclairagePublicStore: inject(ConsommationEclairagePublicStore),
    _pdlsStore: inject(PdlsStore),
  })),
  withState(initialEclairagePublicState),
  withComputed((store) => ({
    consommationsPerYearList: store._eclairagePublicStore.entities,
    consommationsPerYearMap: store._eclairagePublicStore.entityMap,
    isAllDataFilled: computed(() => {
      const consommations = store._eclairagePublicStore.entities();
      const numberYearsAccepted = new Date().getFullYear() - 2021;
      return consommations.length === numberYearsAccepted;
    }),
    emptyYears: computed(() => {
      const consommations = store._eclairagePublicStore.entities();
      const yearsAccepted =
        ConsommationEclairagePublicUtils.consommationEclairagePublicYears();
      const consommationYears = consommations.map(
        (c: ConsommationEclairagePublic) => c.annee,
      );
      return yearsAccepted.filter((year) => !consommationYears.includes(year));
    }),
    yearSelectOptions: computed(() => {
      const consommations = store._eclairagePublicStore.entities();
      const consommationYears = consommations.map(
        (c: ConsommationEclairagePublic) => c.annee,
      );
      const yearsAccepted =
        ConsommationEclairagePublicUtils.consommationEclairagePublicYears();
      return yearsAccepted.map((year) => ({
        label: `${year}`,
        value: year,
        disabled: consommationYears.includes(year),
      }));
    }),
    canWrite: computed(() => {
      const opId = store._opStore.selectedOpId();
      return store._authStore.hasPermissions(
        PERMISSION_MODULE.ECLAIRAGE_PUBLIC,
        PERMISSION_ACTION.WRITE,
        opId,
      );
    }),
    isLoading: store._eclairagePublicStore.isLoading,
    metersCount: computed(() => {
      const canReadPdls = store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.READ,
        store._opStore.selectedOpId(),
      );
      return canReadPdls
        ? store._pdlsStore.pdlListEntities().filter(isEclairagePublic).length
        : 0;
    }),
  })),
  withComputed((store) => ({
    hasNoConsommations: computed(
      () => store._eclairagePublicStore.entities().length === 0,
    ),
    consumptionSeries: computed<ComboChartData[]>(() => {
      const totalYears =
        ConsommationEclairagePublicUtils.consommationEclairagePublicYears();
      const consommations = store._eclairagePublicStore.entities();
      return totalYears.map((year) => {
        const consoForYear = consommations.find((c) => c.annee === year);
        if (!consoForYear) {
          return { category: String(year), barSerie: 0, lineSerie: 0 };
        }
        return {
          category: String(year),
          barSerie: consoForYear.nombrePointsLumineux,
          lineSerie: consoForYear.donneePointsLumineux,
        };
      });
    }),
    chartBarColor: computed(() => 'other-yellow'),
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
    ): Promise<MutationResult<ConsommationEclairagePublic>> => {
      return store._eclairagePublicStore.addConsommation(payload);
    },
    editConsommation: async (
      payload: ConsommationAnnuelleValue,
    ): Promise<MutationResult<ConsommationEclairagePublic>> => {
      return store._eclairagePublicStore.editConsommation(payload);
    },
    hasConsoValue(consommation: ConsommationEclairagePublic | undefined | null): boolean {
      return (
        consommation !== null &&
        consommation !== undefined &&
        consommation.donneePointsLumineux > 0
      );
    },
  })),
);
