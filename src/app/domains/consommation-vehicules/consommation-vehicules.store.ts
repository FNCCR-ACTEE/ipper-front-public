import {
  httpMutation,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import { inject } from '@angular/core';
import { ConsommationVehiculesApiService } from '@domains/consommation-vehicules/consommation-vehicules.api';
import {
  ConsommationAnnuelleValue,
  ConsommationVehicule,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { signalStore, withProps, withState } from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { consommationVehiculesEvents } from './consommation-vehicules.events';

const initialConsommationVehiculesState = {};

export const ConsommationVehiculesStore = signalStore(
  { providedIn: 'root' },
  withState(initialConsommationVehiculesState),
  withProps(() => ({
    _consommationVehiculesApi: inject(ConsommationVehiculesApiService),
    _dispatcher: inject(Dispatcher),
  })),
  withEntityResources(
    (store) => store._consommationVehiculesApi.consommationVehiculeListResource,
  ),
  withMutations((store) => ({
    addConsommation: httpMutation<ConsommationAnnuelleValue, ConsommationVehicule>({
      request: (payload: ConsommationAnnuelleValue) =>
        store._consommationVehiculesApi.addConsommation(payload),
      onSuccess: () => {
        store._consommationVehiculesApi.consommationVehiculeListResource.reload();
        store._dispatcher.dispatch(consommationVehiculesEvents.created());
      },
    }),
    editConsommation: httpMutation<ConsommationAnnuelleValue, ConsommationVehicule>({
      request: (payload: ConsommationAnnuelleValue) =>
        store._consommationVehiculesApi.editConsommation(payload),
      onSuccess: () => {
        store._consommationVehiculesApi.consommationVehiculeListResource.reload();
        store._dispatcher.dispatch(consommationVehiculesEvents.updated());
      },
    }),
  })),
);
