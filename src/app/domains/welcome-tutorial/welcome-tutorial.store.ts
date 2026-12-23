import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  WELCOME_TUTORIAL_SEEN_PREFERENCE,
  WELCOME_TUTORIAL_STEP_IDS,
  WelcomeTutorialMode,
} from './welcome-tutorial.models';
import { shouldShowWelcomeTutorial } from './welcome-tutorial.rules';

interface WelcomeTutorialState {
  mode: WelcomeTutorialMode | null;
  stepIndex: number;
  seenUserIds: string[];
}

const initialState: WelcomeTutorialState = {
  mode: null,
  stepIndex: 0,
  seenUserIds: [],
};

export const WelcomeTutorialStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    shouldShow: computed(() => {
      const user = store._authStore.user();
      if (!user) return false;
      return shouldShowWelcomeTutorial({
        isSeenOnAccount: user.preferences?.[WELCOME_TUTORIAL_SEEN_PREFERENCE] === true,
        isSeenInSession: store.seenUserIds().includes(user.id),
      });
    }),
  })),
  withMethods((store) => ({
    open(mode: WelcomeTutorialMode): void {
      patchState(store, { mode, stepIndex: 0 });
    },
    close(): void {
      patchState(store, { mode: null });
    },
    goToPreviousStep(): void {
      patchState(store, ({ stepIndex }) => ({ stepIndex: Math.max(stepIndex - 1, 0) }));
    },
    goToNextStep(): void {
      patchState(store, ({ stepIndex }) => ({
        stepIndex: Math.min(stepIndex + 1, WELCOME_TUTORIAL_STEP_IDS.length - 1),
      }));
    },
    addSeenUser(userId: string): void {
      patchState(store, ({ seenUserIds }) => ({
        seenUserIds: [...seenUserIds, userId],
      }));
    },
  })),
);
