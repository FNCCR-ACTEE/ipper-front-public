import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { inject } from '@angular/core';
import { signalStore, withProps } from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { TypeOP } from '@domains/op/op.models';
import { AdminDemandesAjoutApiService } from './demandes-ajout.api';
import { demandeAjoutEvents } from './demandes-ajout.events';

interface AcceptDemandeCreationOp {
  demandeId: string;
  typeOp: TypeOP;
}

export const AdminDemandesAjoutStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _api: inject(AdminDemandesAjoutApiService),
    _dispatcher: inject(Dispatcher),
  })),
  withMutations((store) => ({
    accept: httpMutation<AcceptDemandeCreationOp, void>({
      request: ({ demandeId, typeOp }) =>
        store._api.acceptDemandeCreationOp(demandeId, typeOp),
      onSuccess: () => store._dispatcher.dispatch(demandeAjoutEvents.accepted()),
      onError: () => store._dispatcher.dispatch(demandeAjoutEvents.failed()),
    }),
    refuse: httpMutation<string, void>({
      request: (demandeId) => store._api.refuseDemandeCreationOp(demandeId),
      onSuccess: () => store._dispatcher.dispatch(demandeAjoutEvents.refused()),
      onError: () => store._dispatcher.dispatch(demandeAjoutEvents.failed()),
    }),
  })),
);
