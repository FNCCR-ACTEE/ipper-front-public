import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { computed, inject } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { DeclarationsPerimetreApiService } from './declarations-perimetre.api';
import {
  ControleFichier,
  ControleFichierPayload,
  DeclarationsPerimetreState,
  NotifyAdminsResult,
} from './declarations-perimetre.models';

const initialState: DeclarationsPerimetreState = {
  lastControle: null,
};

export const DeclarationsPerimetreStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _api: inject(DeclarationsPerimetreApiService),
  })),
  withComputed((store) => ({
    statut: computed(() => {
      const resource = store._api.statutResource;
      return resource.hasValue() ? resource.value() : undefined;
    }),
    isStatutResolved: computed(() =>
      ['resolved', 'local', 'error'].includes(store._api.statutResource.status()),
    ),
  })),
  withMutations((store) => ({
    controleFichier: httpMutation<ControleFichierPayload, ControleFichier>({
      request: (payload) => store._api.controleFichier(payload),
      onSuccess: (lastControle) => patchState(store, { lastControle }),
    }),
    notifyAdmins: httpMutation<string, NotifyAdminsResult>({
      request: (opId) => store._api.notifyAdmins(opId),
      onError: (error) => {
        if (ApiBaseService.isHttpError(error, 409)) {
          store._api.statutResource.reload();
        }
      },
    }),
  })),
  withMethods((store) => ({
    clearLastControle: (): void => patchState(store, { lastControle: null }),
    reloadStatut: (): void => {
      store._api.statutResource.reload();
    },
  })),
);
