export type WelcomeTutorialMode = 'first-visit' | 'home';

export const WELCOME_TUTORIAL_STEP_IDS = [
  'sites',
  'consommations',
  'flotte',
  'aide',
] as const;

export type WelcomeTutorialStepId = (typeof WELCOME_TUTORIAL_STEP_IDS)[number];

export const WELCOME_TUTORIAL_SEEN_PREFERENCE = 'tutoBienvenueVu';

export interface WelcomeTutorialContext {
  isSeenOnAccount: boolean;
  isSeenInSession: boolean;
}
