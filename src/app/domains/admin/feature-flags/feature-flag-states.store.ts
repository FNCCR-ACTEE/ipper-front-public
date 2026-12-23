import { computed, inject } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { AdminFeatureFlagStatesApiService } from './feature-flag-states.api';
import {
  featureFlagStateEvents,
  featureFlagStateMutationEvents,
} from './feature-flag-states.events';
import {
  FeatureFlagState,
  ReplaceFeatureFlagPayload,
} from './feature-flag-states.models';

export const AdminFeatureFlagStatesStore = signalStore(
  { providedIn: 'root' },
  withProps(() => {
    const _api = inject(AdminFeatureFlagStatesApiService);
    return {
      _api,
      _dispatcher: inject(Dispatcher),
      _statesResource: _api.statesResource,
    };
  }),
  withComputed((store) => ({
    states: computed(() =>
      store._statesResource.hasValue() ? store._statesResource.value() : [],
    ),
    isLoading: computed(() => store._statesResource.isLoading()),
    error: computed(() => store._statesResource.error()),
  })),
  withMethods((store) => ({
    reload: (): void => {
      store._statesResource.reload();
    },
  })),
  withMutations((store) => ({
    replace: httpMutation<ReplaceFeatureFlagPayload, FeatureFlagState>({
      request: ({ name, isEnabled }) => store._api.replaceFlag(name, isEnabled),
      onSuccess: () => store._dispatcher.dispatch(featureFlagStateEvents.replaced()),
    }),
    remove: httpMutation<string, void>({
      request: (name) => store._api.deleteFlag(name),
      onSuccess: () => store._dispatcher.dispatch(featureFlagStateEvents.removed()),
    }),
  })),
  withEvents((store) => [on(featureFlagStateMutationEvents, () => store.reload())]),
);
