import { computed, inject } from '@angular/core';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { JourneyType } from '@domains/op/op.models';
import { ResolveUserOpUseCase } from '@domains/op/use-cases/resolveUserOp.usecase';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';

interface NoAccessState {
  journeyType: JourneyType | null;
}

const initialState: NoAccessState = {
  journeyType: null,
};

export const NoAccessStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _authStore: inject(AuthenticationStore),
    _opStore: inject(OpStore),
    _resolveUserOpUseCase: inject(ResolveUserOpUseCase),
  })),
  withComputed((store) => ({
    connectedUserEmail: store._authStore.connectedUserEmail,
    user: store._authStore.connectedUser,
    isPrivateOrganisme: computed(() => store.journeyType() === 'private_entity'),
  })),
  withMethods((store) => ({
    loadOp: async (): Promise<void> => {
      const user = store.user();
      if (user === null) {
        return;
      }
      const { journeyType } = await store._resolveUserOpUseCase.execute(user);
      patchState(store, { journeyType });
    },
  })),
  withHooks((store) => ({
    onInit(): void {
      void store.loadOp();
    },
  })),
);
