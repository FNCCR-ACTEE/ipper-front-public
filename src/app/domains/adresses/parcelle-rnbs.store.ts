import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { captureException } from '@sentry/angular';
import { catchError, defer, EMPTY, from, map, mergeMap, pipe, tap } from 'rxjs';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { ParcelleRnbsState, RNB } from '@domains/adresses/adresses.models';

const initialState: ParcelleRnbsState = {
  rnbsByParcelle: {},
  loadingParcelles: [],
};

export const ParcelleRnbsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _adressesApi: inject(AdressesApiService),
  })),
  withComputed((store) => ({
    _loadingParcelles: computed(() => new Set(store.loadingParcelles())),
  })),
  withMethods((store) => {
    const isKnown = (reference: string): boolean =>
      reference in store.rnbsByParcelle() || store._loadingParcelles().has(reference);

    const markLoading = (references: string[]): void =>
      patchState(store, (state) => ({
        loadingParcelles: [...state.loadingParcelles, ...references],
      }));

    const settle = (reference: string, rnbs: RNB[] | null): void =>
      patchState(store, (state) => ({
        loadingParcelles: state.loadingParcelles.filter((ref) => ref !== reference),
        rnbsByParcelle:
          rnbs === null
            ? state.rnbsByParcelle
            : { ...state.rnbsByParcelle, [reference]: rnbs },
      }));

    return {
      isLoading: (references: readonly string[]): boolean =>
        references.some((reference) => store._loadingParcelles().has(reference)),
      loadForParcelles: rxMethod<readonly string[]>(
        pipe(
          map((references) => [...new Set(references)].filter((ref) => !isKnown(ref))),
          tap(markLoading),
          mergeMap((references) => from(references)),
          mergeMap((reference) =>
            defer(() => store._adressesApi.getRnbsByParcelle(reference)).pipe(
              tap((rnbs) => settle(reference, rnbs)),
              catchError((error: unknown) => {
                captureException(error, {
                  tags: { feature: 'parcelle-rnbs', operation: 'load-rnbs' },
                  level: 'error',
                });
                settle(reference, null);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
    };
  }),
);
