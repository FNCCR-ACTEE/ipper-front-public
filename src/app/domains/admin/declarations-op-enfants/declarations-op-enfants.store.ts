import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AdminDeclarationsOpEnfantsApiService } from './declarations-op-enfants.api';
import {
  ImportHorsPlateformePayload,
  ImportHorsPlateformeResponse,
} from './declarations-op-enfants.models';

interface AdminDeclarationsOpEnfantsState {
  lastImport: ImportHorsPlateformeResponse | null;
}

const initialState: AdminDeclarationsOpEnfantsState = {
  lastImport: null,
};

export const AdminDeclarationsOpEnfantsStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _api: inject(AdminDeclarationsOpEnfantsApiService),
  })),
  withMutations((store) => ({
    importHorsPlateforme: httpMutation<
      ImportHorsPlateformePayload,
      ImportHorsPlateformeResponse
    >({
      request: (payload) => store._api.importHorsPlateforme(payload),
      onSuccess: (lastImport) => patchState(store, { lastImport }),
    }),
  })),
  withMethods((store) => ({
    clearLastImport: (): void => patchState(store, { lastImport: null }),
  })),
);
