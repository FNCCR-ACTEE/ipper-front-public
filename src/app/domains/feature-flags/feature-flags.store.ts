import { DOCUMENT } from '@angular/common';
import { computed, inject, linkedSignal, ResourceSnapshot } from '@angular/core';
import {
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import {
  EMPTY,
  fromEvent,
  interval,
  map,
  Observable,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { featureFlagStateMutationEvents } from '@domains/admin/feature-flags/feature-flag-states.events';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { FeatureFlagsApiService } from './feature-flags.api';
import { FeatureFlagName } from './feature-flags.models';

export const FEATURE_FLAGS_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

function refreshTicksWhileVisible$(
  document: Document,
  periodMs: number,
): Observable<number> {
  const isVisible = () => document.visibilityState === 'visible';
  return fromEvent(document, 'visibilitychange').pipe(
    map(isVisible),
    startWith(isVisible()),
    switchMap((visible, changeIndex) => {
      if (!visible) {
        return EMPTY;
      }
      const ticks$ = interval(periodMs);
      const isBackToForeground = changeIndex > 0;
      return isBackToForeground ? ticks$.pipe(startWith(0)) : ticks$;
    }),
  );
}

export const FeatureFlagsStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _document: inject(DOCUMENT),
    _enabledResource: inject(FeatureFlagsApiService).enabledFlagNamesResource,
  })),
  withComputed((store) => ({
    // A failed refresh keeps the last known flags rather than switching every feature off.
    enabledNames: linkedSignal<ResourceSnapshot<string[]>, ReadonlySet<string>>({
      source: store._enabledResource.snapshot,
      computation: (snapshot, previous) =>
        snapshot.status === 'error'
          ? (previous?.value ?? new Set())
          : new Set(snapshot.value),
    }),
  })),
  withComputed((store) => ({
    isEnabled: computed(() => {
      const enabled = store.enabledNames();
      return (name: FeatureFlagName): boolean => enabled.has(name);
    }),
  })),
  withMethods((store) => ({
    _refresh: (): void => {
      // linkedSignal is lazy: read it before reloading so a failed reload falls back to the flags known now.
      store.enabledNames();
      store._enabledResource.reload();
    },
  })),
  withMethods((store) => ({
    _refreshOn: rxMethod<unknown>(tap(() => store._refresh())),
  })),
  withHooks({
    onInit(store) {
      store._refreshOn(
        refreshTicksWhileVisible$(store._document, FEATURE_FLAGS_REFRESH_INTERVAL_MS),
      );
    },
  }),
  withEvents((store) => [on(featureFlagStateMutationEvents, () => store._refresh())]),
);
