import { computed, inject } from '@angular/core';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { WATER_UNIT } from '@domains/consommations-eau/consommations-eau.models';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SaveState } from '@features/site-table/edit/site-table-edit.model';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import { getUnitLabel } from '@shared/tools/units.utils';
import { EMPTY, map, pipe, switchMap, tap, timer } from 'rxjs';
import {
  formatWaterChartTooltip,
  minutesBetween,
  toWaterAnnualChartData,
  toWaterChartEmptyYears,
  toWaterHistoryRows,
} from './consommation-eau-pdl.utils';

export const WATER_SAVE_STATE_TICK_MS = 30_000;

export type WaterSaveTarget = number | 'deletion';

interface ConsommationEauPdlState {
  isEditMode: boolean;
  lastSavedAt: Date | null;
  failedSaves: WaterSaveTarget[];
  now: Date;
  selectedYears: number[];
}

const createInitialState = (): ConsommationEauPdlState => ({
  isEditMode: false,
  lastSavedAt: null,
  failedSaves: [],
  now: new Date(),
  selectedYears: [],
});

export const ConsommationEauPdlStore = signalStore(
  withProps(() => ({
    _waterStore: inject(ConsommationsEauStore),
    _pdlStore: inject(PdlsStore),
    _authStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
  })),
  withState(createInitialState),
  withComputed((store) => ({
    unit: computed(() => getUnitLabel(WATER_UNIT)),
    history: computed(() => store._waterStore.historyValue()?.items ?? []),
    canWrite: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        store._opStore.selectedOpId(),
      ),
    ),
    canDelete: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.DELETE,
        store._opStore.selectedOpId(),
      ),
    ),
    isSaving: computed(
      () =>
        store._waterStore.createYearsIsPending() ||
        store._waterStore.correctYearIsPending() ||
        store._waterStore.deleteYearsIsPending(),
    ),
  })),
  withComputed((store) => ({
    rows: computed(() =>
      toWaterHistoryRows(store.history()).map((row) => ({
        id: String(row.annee),
        data: row,
      })),
    ),
    chartTitle: computed(() =>
      ConsommationUtils.buildComparaisonTitle('eau', store.unit()),
    ),
    chartYAxisLabel: computed(() => `Consommation en ${store.unit()}`),
    chartData: computed(() => toWaterAnnualChartData(store.history())),
    chartEmptyYears: computed(() => toWaterChartEmptyYears(store.history())),
    isEditing: computed(() => store.isEditMode() && store.canWrite()),
    selectedCount: computed(() => store.selectedYears().length),
    saveState: computed<SaveState>(() => {
      if (store.isSaving()) {
        return 'saving';
      }
      if (store.failedSaves().length > 0) {
        return 'error';
      }
      return store.lastSavedAt() ? 'saved' : 'idle';
    }),
    minutesSinceLastSave: computed(() => {
      const lastSavedAt = store.lastSavedAt();
      return lastSavedAt ? minutesBetween(lastSavedAt, store.now()) : null;
    }),
  })),
  withComputed((store) => ({
    resultCount: computed(() => store.rows().length),
  })),
  withMethods((store) => ({
    formatChartTooltip: (params: unknown): string =>
      formatWaterChartTooltip(params, store.history(), store.unit()),
    isYearSelected: (year: number): boolean => store.selectedYears().includes(year),
    enterEditMode: (): void => {
      patchState(store, { ...createInitialState(), isEditMode: true });
    },
    leaveEditMode: (): void => {
      patchState(store, { isEditMode: false, selectedYears: [], failedSaves: [] });
    },
    markSaved: (...targets: WaterSaveTarget[]): void => {
      const savedAt = new Date();
      patchState(store, ({ failedSaves }) => ({
        lastSavedAt: savedAt,
        now: savedAt,
        failedSaves: failedSaves.filter((failed) => !targets.includes(failed)),
      }));
    },
    markSaveFailed: (target: WaterSaveTarget): void => {
      patchState(store, ({ failedSaves }) => ({
        failedSaves: [...failedSaves.filter((failed) => failed !== target), target],
      }));
    },
    clearSaveFailure: (target: WaterSaveTarget): void => {
      patchState(store, ({ failedSaves }) => ({
        failedSaves: failedSaves.filter((failed) => failed !== target),
      }));
    },
    toggleYearSelection: (year: number): void => {
      patchState(store, ({ selectedYears }) => ({
        selectedYears: selectedYears.includes(year)
          ? selectedYears.filter((selected) => selected !== year)
          : [...selectedYears, year],
      }));
    },
    clearSelection: (): void => {
      patchState(store, { selectedYears: [] });
    },
    _tickWhileSaved: rxMethod<Date | null>(
      pipe(
        switchMap((lastSavedAt) =>
          lastSavedAt
            ? timer(WATER_SAVE_STATE_TICK_MS, WATER_SAVE_STATE_TICK_MS).pipe(
                map(() => new Date()),
              )
            : EMPTY,
        ),
        tap((now) => patchState(store, { now })),
      ),
    ),
  })),
  withHooks({
    onInit(store) {
      store._tickWhileSaved(store.lastSavedAt);
    },
  }),
);
