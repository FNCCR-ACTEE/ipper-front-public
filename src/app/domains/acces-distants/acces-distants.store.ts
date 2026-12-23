import { computed, inject, resource } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import {
  ClesApiApiService,
  readCreatedApiKey,
  readPartnerKey,
} from '@domains/admin/cles-api/cles-api.api';
import {
  ApiKey,
  ApiKeyList,
  CreatedApiKey,
  CreateOpApiKeyPayload,
} from '@domains/admin/cles-api/cles-api.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { canManageRemoteAccess } from '@domains/team-management/team-management.utils';

const EMPTY_API_KEY_LIST: ApiKeyList = {
  items: [],
  total: 0,
  nombreActives: 0,
};

export const AccesDistantsStore = signalStore(
  { providedIn: 'root' },
  withProps(() => {
    const api = inject(ClesApiApiService);
    const opStore = inject(OpStore);
    const auth = inject(AuthenticationStore);
    return {
      _api: api,
      _keysResource: resource({
        params: () => {
          const opId = opStore.selectedOpId();
          if (!opId || !canManageRemoteAccess(auth.userPermissions(), opId)) {
            return undefined;
          }
          return opId;
        },
        loader: ({ params: opId }): Promise<ApiKeyList> => api.getOpKeys(opId),
        defaultValue: EMPTY_API_KEY_LIST,
      }),
    };
  }),
  withComputed((store) => {
    const list = computed(() =>
      store._keysResource.hasValue() ? store._keysResource.value() : EMPTY_API_KEY_LIST,
    );
    return {
      keys: computed(() => list().items),
      activeCount: computed(() => list().nombreActives),
      isLoading: computed(() => store._keysResource.isLoading()),
      error: computed(() => store._keysResource.error()),
    };
  }),
  withMutations((store) => ({
    create: httpMutation<CreateOpApiKeyPayload, CreatedApiKey>({
      request: (payload) => store._api.createOpKey(payload),
      parse: (body) => readCreatedApiKey(body),
      onSuccess: () => {
        store._keysResource.reload();
      },
    }),
    revoke: httpMutation<string, ApiKey>({
      request: (id) => store._api.revokeOpKey(id),
      parse: (body) => readPartnerKey(body, 'POST /partners/keys/{id}/revoke'),
      onSuccess: () => {
        store._keysResource.reload();
      },
    }),
  })),
);
