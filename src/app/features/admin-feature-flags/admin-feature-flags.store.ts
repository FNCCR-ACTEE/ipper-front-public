import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  FEATURE_FLAG_CATALOG,
  FeatureFlagState,
} from '@domains/admin/feature-flags/feature-flag-states.models';
import { AdminFeatureFlagStatesStore } from '@domains/admin/feature-flags/feature-flag-states.store';
import { FeatureFlagRow } from './admin-feature-flags.models';

export const AdminFeatureFlagsStore = signalStore(
  withProps(() => ({
    _statesStore: inject(AdminFeatureFlagStatesStore),
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    rows: computed<FeatureFlagRow[]>(() => {
      const states = new Map(store._statesStore.states().map((s) => [s.name, s]));
      return FEATURE_FLAG_CATALOG.map((definition) => {
        const state = states.get(definition.name);
        return {
          ...definition,
          isEnabled: state?.isEnabled ?? false,
          updatedByName: state?.updatedByName ?? null,
          updatedAt: state?.updatedAt ?? null,
        };
      });
    }),
    obsoleteFlags: computed<FeatureFlagState[]>(() => {
      const known = new Set<string>(
        FEATURE_FLAG_CATALOG.map((definition) => definition.name),
      );
      return store._statesStore.states().filter((state) => !known.has(state.name));
    }),
    isLoading: store._statesStore.isLoading,
    error: store._statesStore.error,
    canWrite: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.WRITE,
        null,
      ),
    ),
    canDelete: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.DELETE,
        null,
      ),
    ),
  })),
);
