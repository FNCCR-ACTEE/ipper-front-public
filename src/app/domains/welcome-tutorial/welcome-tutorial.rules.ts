import { WelcomeTutorialContext } from './welcome-tutorial.models';

export function shouldShowWelcomeTutorial({
  isSeenOnAccount,
  isSeenInSession,
}: WelcomeTutorialContext): boolean {
  return !isSeenOnAccount && !isSeenInSession;
}
