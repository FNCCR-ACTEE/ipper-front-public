import { computed, inject } from '@angular/core';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { signalStore, withComputed, withProps } from '@ngrx/signals';

export const SaisieConsommationEauStore = signalStore(
  withProps(() => ({
    _consommationsEauStore: inject(ConsommationsEauStore),
  })),
  withComputed((store) => ({
    hasHistoryError: computed(() => !!store._consommationsEauStore.entryHistoryError()),
    isSaving: store._consommationsEauStore.createYearsIsPending,
  })),
);
