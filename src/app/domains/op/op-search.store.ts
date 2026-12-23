import { inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap, timer } from 'rxjs';
import { OpApiService } from './op.api';
import { OpSearchHit } from './op.models';

const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 300;

interface OpSearchState {
  results: OpSearchHit[];
  searching: boolean;
  searchFailed: boolean;
}

const initialState: OpSearchState = {
  results: [],
  searching: false,
  searchFailed: false,
};

export const OpSearchStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _api: inject(OpApiService),
  })),
  withMethods((store) => ({
    search: rxMethod<string>(
      pipe(
        switchMap((term) => {
          const query = term.trim();
          if (query.length < SEARCH_MIN_LENGTH) {
            patchState(store, { results: [], searching: false, searchFailed: false });
            return EMPTY;
          }
          patchState(store, { searchFailed: false });
          return timer(SEARCH_DEBOUNCE_MS).pipe(
            tap(() => patchState(store, { searching: true })),
            switchMap(() =>
              store._api.lookupOrganismes$(query).pipe(
                tap((results) => patchState(store, { results, searching: false })),
                catchError(() => {
                  patchState(store, {
                    results: [],
                    searching: false,
                    searchFailed: true,
                  });
                  return EMPTY;
                }),
              ),
            ),
          );
        }),
      ),
    ),
  })),
);
