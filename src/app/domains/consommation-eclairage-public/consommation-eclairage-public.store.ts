import {
  httpMutation,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import { inject } from '@angular/core';
import { ConsommationEclairagePublicApiService } from '@domains/consommation-eclairage-public/consommation-eclairage-public.api';
import {
  ConsommationAnnuelleValue,
  ConsommationEclairagePublic,
} from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { signalStore, withProps } from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { consommationEclairagePublicEvents } from './consommation-eclairage-public.events';

export const ConsommationEclairagePublicStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _consommationEclairagePublicApi: inject(ConsommationEclairagePublicApiService),
    _dispatcher: inject(Dispatcher),
  })),
  withEntityResources(
    (store) =>
      store._consommationEclairagePublicApi.consommationEclairagePublicListResource,
  ),
  withMutations((store) => ({
    addConsommation: httpMutation<ConsommationAnnuelleValue, ConsommationEclairagePublic>(
      {
        request: (payload: ConsommationAnnuelleValue) =>
          store._consommationEclairagePublicApi.addConsommation(payload),
        onSuccess: () => {
          store._consommationEclairagePublicApi.consommationEclairagePublicListResource.reload();
          store._dispatcher.dispatch(consommationEclairagePublicEvents.created());
        },
      },
    ),
    editConsommation: httpMutation<
      ConsommationAnnuelleValue,
      ConsommationEclairagePublic
    >({
      request: (payload: ConsommationAnnuelleValue) =>
        store._consommationEclairagePublicApi.editConsommation(payload),
      onSuccess: () => {
        store._consommationEclairagePublicApi.consommationEclairagePublicListResource.reload();
        store._dispatcher.dispatch(consommationEclairagePublicEvents.updated());
      },
    }),
  })),
);
