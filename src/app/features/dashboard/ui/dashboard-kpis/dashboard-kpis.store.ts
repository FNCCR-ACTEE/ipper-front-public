import { withComputed, withProps, withState } from '@ngrx/signals';
import { signalStore } from '@ngrx/signals';
import { computed, inject } from '@angular/core';
import { formatNumber } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { initialKpisState, KpisStore } from '@domains/kpis/kpis.store';

export const DashboardKpisStore = signalStore(
  { providedIn: 'root' },
  withState(initialKpisState),
  withProps(() => ({
    _kpisStore: inject(KpisStore),
    locale: inject(LOCALE_ID),
  })),
  withComputed((_, _kpisStore = inject(KpisStore), locale = inject(LOCALE_ID)) => ({
    getKpis: computed(() => {
      return {
        surfacePlancherTotale: formatNumber(_kpisStore.surfacePlancherTotale(), locale),
        nombreSites: formatNumber(_kpisStore.nombreSites(), locale),
        nombrePdl: formatNumber(_kpisStore.nombrePdl(), locale),
      };
    }),
  })),
);
