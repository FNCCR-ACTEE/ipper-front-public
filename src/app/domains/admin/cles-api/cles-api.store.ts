import { computed, inject } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { signalStore, withComputed, withHooks, withProps } from '@ngrx/signals';
import { ClesApiApiService, readCreatedApiKey, readPartnerKey } from './cles-api.api';
import {
  ApiKey,
  CreatedApiKey,
  CreateApiKeyPayload,
  isCollectiviteApiKey,
  UpdateApiKeyPayload,
} from './cles-api.models';

export const ClesApiStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _api: inject(ClesApiApiService),
  })),
  withComputed((store) => ({
    keys: computed(() =>
      store._api.internalKeysResource.hasValue()
        ? store._api.internalKeysResource.value().items
        : [],
    ),
    isLoading: computed(() => store._api.internalKeysResource.isLoading()),
    error: computed(() => store._api.internalKeysResource.error()),
  })),
  withComputed((store) => ({
    internalKeys: computed(() =>
      store.keys().filter((key) => !isCollectiviteApiKey(key)),
    ),
    collectiviteKeys: computed(() =>
      store.keys().filter((key) => isCollectiviteApiKey(key)),
    ),
  })),
  withMutations((store) => ({
    create: httpMutation<CreateApiKeyPayload, CreatedApiKey>({
      request: (payload) => store._api.createInternalKey(payload),
      parse: (body) => readCreatedApiKey(body),
      onSuccess: () => {
        store._api.internalKeysResource.reload();
      },
    }),
    update: httpMutation<{ id: string; payload: UpdateApiKeyPayload }, ApiKey>({
      request: ({ id, payload }) => store._api.updateInternalKey(id, payload),
      parse: (body) => readPartnerKey(body, 'PATCH /partners/keys/{id}'),
      onSuccess: () => {
        store._api.internalKeysResource.reload();
      },
    }),
    revoke: httpMutation<string, ApiKey>({
      request: (id) => store._api.revokeInternalKey(id),
      parse: (body) => readPartnerKey(body, 'POST /partners/keys/{id}/revoke'),
      onSuccess: () => {
        store._api.internalKeysResource.reload();
      },
    }),
  })),
  withHooks({
    onInit(store) {
      store._api.loadAllKeys();
    },
  }),
);
