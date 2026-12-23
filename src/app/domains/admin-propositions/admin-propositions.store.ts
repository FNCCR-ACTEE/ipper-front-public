import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withMethods, withProps } from '@ngrx/signals';
import { AdminPropositionsApiService } from './admin-propositions.api';
import {
  AdminProposition,
  ProposeAdminPayload,
  ProposeAdminResult,
} from './admin-propositions.models';

export const AdminPropositionsStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _api: inject(AdminPropositionsApiService),
  })),
  withComputed((store) => ({
    propositions: computed((): AdminProposition[] => {
      const resource = store._api.propositionsResource;
      return resource.hasValue() ? resource.value() : [];
    }),
    isLoading: computed(() => store._api.propositionsResource.isLoading()),
  })),
  withMutations((store) => ({
    proposeAdmin: httpMutation<ProposeAdminPayload, ProposeAdminResult>({
      request: (payload) => store._api.proposeAdmin(payload),
      onSuccess: () => store._api.propositionsResource.reload(),
    }),
  })),
  withMethods((store) => ({
    track: (): void => store._api.track(),
  })),
);
