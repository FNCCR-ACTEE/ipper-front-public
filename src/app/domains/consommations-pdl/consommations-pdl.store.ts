import { inject } from '@angular/core';
import { signalStore, withMethods } from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { firstValueFrom, tap } from 'rxjs';
import { withResource } from '@shared/tools/signal-store-features';
import { consommationPdlEvents } from './consommations-pdl.events';
import { PdlConsommationApiService } from './consommations-pdl-api.service';
import {
  ConsommationCorrection,
  ConsommationCreate,
  ConsommationResolution,
  ConsommationResponse,
} from './consommations-pdl-types';

export const PdlConsommationStore = signalStore(
  withResource(() => inject(PdlConsommationApiService).pdlConsommationResources, {
    name: 'consommations',
  }),
  withResource(() => inject(PdlConsommationApiService).pdlConsommationKpiResource, {
    name: 'consommationsKpi',
  }),
  withResource(() => inject(PdlConsommationApiService).pdlAnnualConsommationsResource, {
    name: 'annualConsommations',
  }),
  withMethods(
    (
      _store,
      api = inject(PdlConsommationApiService),
      dispatcher = inject(Dispatcher),
    ) => ({
      createConsommation(data: ConsommationCreate): Promise<ConsommationResponse> {
        return firstValueFrom(
          api
            .createConsommation(data)
            .pipe(tap(() => dispatcher.dispatch(consommationPdlEvents.created()))),
        );
      },

      updateConsommation(
        consommationId: string,
        data: ConsommationCreate,
      ): Promise<ConsommationResponse> {
        return firstValueFrom(
          api
            .editConsommation(consommationId, data)
            .pipe(tap(() => dispatcher.dispatch(consommationPdlEvents.updated()))),
        );
      },

      correctConsommation(
        consommationId: string,
        correction: ConsommationCorrection,
      ): Promise<ConsommationResponse> {
        return firstValueFrom(
          api
            .correctConsommation(consommationId, correction)
            .pipe(tap(() => dispatcher.dispatch(consommationPdlEvents.updated()))),
        );
      },

      resolveConflict(
        consommationId: string,
        resolution: ConsommationResolution,
      ): Promise<ConsommationResponse> {
        return firstValueFrom(
          api
            .resolveConsommation(consommationId, resolution)
            .pipe(tap(() => dispatcher.dispatch(consommationPdlEvents.updated()))),
        );
      },

      deleteConsommation(consommationId: string): Promise<void> {
        return firstValueFrom(api.deleteConsommation(consommationId));
      },
    }),
  ),
);
