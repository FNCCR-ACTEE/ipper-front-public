import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { computed, effect, inject, Injector, resource, untracked } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { withResource } from '@shared/tools/signal-store-features';
import { ConsommationsEauApiService } from './consommations-eau.api';
import { consommationEauEvents } from './consommations-eau.events';
import {
  ConsommationEauAnnee,
  ConsommationEauCorrection,
  ConsommationsEauResponse,
  ConsommationsEauSaisie,
  ConsommationsEauSuppression,
} from './consommations-eau.models';
import { enteredYears, isStaleHistoryError } from './consommations-eau.utils';

interface ConsommationsEauState {
  entryPdlId: string | null;
}

const initialState: ConsommationsEauState = {
  entryPdlId: null,
};

const selectedWaterPdlId = (
  pdlsStore: InstanceType<typeof PdlsStore>,
): string | undefined => {
  const pdlId = pdlsStore.selectedPdlId();
  return pdlId && pdlsStore.isSelectedPdlWaterMeter() ? pdlId : undefined;
};

const waitUntil = (condition: () => boolean, injector: Injector): Promise<void> => {
  if (untracked(condition)) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const watcher = effect(
      () => {
        if (condition()) {
          watcher.destroy();
          resolve();
        }
      },
      { injector },
    );
  });
};

export const ConsommationsEauStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _api: inject(ConsommationsEauApiService),
    _dispatcher: inject(Dispatcher),
    _pdlsStore: inject(PdlsStore),
    _injector: inject(Injector),
  })),
  withResource(
    () => {
      const api = inject(ConsommationsEauApiService);
      const pdlsStore = inject(PdlsStore);
      return resource({
        params: () => selectedWaterPdlId(pdlsStore),
        loader: ({ params: pdlId }) => api.getHistory(pdlId),
      });
    },
    { name: 'history' },
  ),
  withResource(
    () => {
      const api = inject(ConsommationsEauApiService);
      const pdlsStore = inject(PdlsStore);
      return resource({
        params: () => selectedWaterPdlId(pdlsStore),
        loader: ({ params: pdlId }) => api.getKpi(pdlId),
      });
    },
    { name: 'kpi' },
  ),
  withComputed((store) => ({
    _isEntryOnSelectedPdl: computed(() => {
      const entryPdlId = store.entryPdlId();
      return entryPdlId !== null && entryPdlId === selectedWaterPdlId(store._pdlsStore);
    }),
  })),
  withProps((store) => ({
    _entryHistoryResource: resource({
      params: () =>
        store._isEntryOnSelectedPdl() ? undefined : (store.entryPdlId() ?? undefined),
      loader: ({ params: pdlId }) => store._api.getHistory(pdlId),
    }),
  })),
  withComputed((store) => ({
    _currentEntryResource: computed(() =>
      store._isEntryOnSelectedPdl()
        ? store._historyResource
        : store._entryHistoryResource,
    ),
  })),
  withComputed((store) => ({
    entryHistoryIsLoading: computed(() => store._currentEntryResource().isLoading()),
    entryHistoryError: computed(() => store._currentEntryResource().error()),
    enteredYears: computed(() => {
      const history = store._currentEntryResource();
      return history.hasValue() ? enteredYears(history.value().items) : [];
    }),
  })),
  withMethods((store) => ({
    _reloadAll: (): void => {
      store.historyReload();
      store.kpiReload();
      store._entryHistoryResource.reload();
    },
    async loadEntryHistory(pdlId: string): Promise<void> {
      const isSameEntry = store.entryPdlId() === pdlId;
      patchState(store, { entryPdlId: pdlId });
      if (store._isEntryOnSelectedPdl()) {
        if (store.historyError()) {
          store.historyReload();
        }
      } else if (isSameEntry) {
        store._entryHistoryResource.reload();
      }
      await waitUntil(() => !store.entryHistoryIsLoading(), store._injector);
    },
  })),
  withMutations((store) => ({
    createYears: httpMutation<ConsommationsEauSaisie, ConsommationsEauResponse>({
      request: (payload) => store._api.createYears(payload),
      onSuccess: () => {
        store._reloadAll();
        store._dispatcher.dispatch(consommationEauEvents.created());
      },
      onError: (error) => {
        if (isStaleHistoryError(error)) {
          store._reloadAll();
        }
      },
    }),
    correctYear: httpMutation<ConsommationEauCorrection, ConsommationEauAnnee>({
      request: (payload) => store._api.correctYear(payload),
      onSuccess: () => {
        store._reloadAll();
        store._dispatcher.dispatch(consommationEauEvents.updated());
      },
    }),
    deleteYears: httpMutation<ConsommationsEauSuppression, void>({
      request: (payload) => store._api.deleteYears(payload),
      onSuccess: () => {
        store._reloadAll();
        store._dispatcher.dispatch(consommationEauEvents.deleted());
      },
    }),
  })),
);
