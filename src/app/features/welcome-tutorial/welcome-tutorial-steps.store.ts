import { computed, inject } from '@angular/core';
import { signalStore, withComputed } from '@ngrx/signals';
import { WELCOME_TUTORIAL_STEP_IDS } from '@domains/welcome-tutorial/welcome-tutorial.models';
import { WelcomeTutorialStore } from '@domains/welcome-tutorial/welcome-tutorial.store';
import { WELCOME_TUTORIAL_STEPS } from './welcome-tutorial.steps';

export const WelcomeTutorialStepsStore = signalStore(
  withComputed((_, tutorialStore = inject(WelcomeTutorialStore)) => ({
    steps: computed(() =>
      WELCOME_TUTORIAL_STEP_IDS.map((id) => ({ id, ...WELCOME_TUTORIAL_STEPS[id] })),
    ),
    stepNumber: computed(() => tutorialStore.stepIndex() + 1),
    isFirstStep: computed(() => tutorialStore.stepIndex() === 0),
    isOpenedFromHome: computed(() => tutorialStore.mode() === 'home'),
  })),
  withComputed(({ steps, stepNumber }) => ({
    currentStep: computed(() => steps()[stepNumber() - 1]),
    isLastStep: computed(() => stepNumber() === steps().length),
  })),
);
