import { computed, inject } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { McpAuthorizationsApiService } from './mcp-authorizations.api';
import { mcpAuthorizationEvents } from './mcp-authorizations.events';
import { McpAuthorization } from './mcp-authorizations.models';

interface McpAuthorizationsState {
  allUsers: boolean;
}

const initialState: McpAuthorizationsState = {
  allUsers: false,
};

export const McpAuthorizationsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps((store) => {
    const _api = inject(McpAuthorizationsApiService);
    return {
      _api,
      _dispatcher: inject(Dispatcher),
      _authorizationsResource: _api.createAuthorizationsResource(() => store.allUsers()),
    };
  }),
  withComputed((store) => ({
    authorizations: computed(() =>
      store._authorizationsResource.hasValue()
        ? store._authorizationsResource.value()
        : [],
    ),
    isLoading: computed(() => store._authorizationsResource.isLoading()),
    error: computed(() => store._authorizationsResource.error()),
  })),
  withMethods((store) => ({
    setAllUsers: (allUsers: boolean): void => {
      patchState(store, { allUsers });
    },
    reload: (): void => {
      store._authorizationsResource.reload();
    },
  })),
  withMutations((store) => ({
    revoke: httpMutation<string, McpAuthorization>({
      request: (authorizationId) => store._api.revokeAuthorization(authorizationId),
      onSuccess: () => store._dispatcher.dispatch(mcpAuthorizationEvents.revoked()),
    }),
  })),
  withEvents((store) => [on(mcpAuthorizationEvents.revoked, () => store.reload())]),
);
