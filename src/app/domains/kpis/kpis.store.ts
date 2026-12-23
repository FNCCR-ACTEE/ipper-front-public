import { patchState, signalStore, withHooks, withProps, withState } from '@ngrx/signals';
import { effect, inject } from '@angular/core';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { siteMutationEvents } from '@domains/sites/sites.events';
import { pdlMutationEvents } from '@domains/pdls/pdls.events';
import { batimentEvents } from '@domains/batiment/batiment.events';
import { KpisResponse } from './kpis.model';
import { KpisApiService } from './kpis.api';

export const initialKpisState: KpisResponse = {
  surfacePlancherTotale: 0,
  nombreSites: 0,
  nombrePdl: 0,
  hasBatimentsSansSurface: false,
};

export const KpisStore = signalStore(
  { providedIn: 'root' },
  withState(initialKpisState),
  withProps(() => ({
    _kpisApiService: inject(KpisApiService),
  })),
  withEvents((store) => [
    on(siteMutationEvents, () => store._kpisApiService.kpisResource.reload()),
    on(pdlMutationEvents, () => store._kpisApiService.kpisResource.reload()),
    on(batimentEvents.updated, () => store._kpisApiService.kpisResource.reload()),
  ]),
  withHooks((store) => ({
    onInit: () => {
      effect(() => {
        const kpisResource = store._kpisApiService.kpisResource;
        if (kpisResource.hasValue()) {
          patchState(store, kpisResource.value());
        } else if (kpisResource.error()) {
          patchState(store, initialKpisState);
        }
      });
    },
  })),
);
