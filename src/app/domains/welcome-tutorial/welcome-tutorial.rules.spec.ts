import { shouldShowWelcomeTutorial } from './welcome-tutorial.rules';

describe('shouldShowWelcomeTutorial', () => {
  it('should show the tutorial when it was never seen', () => {
    expect(
      shouldShowWelcomeTutorial({ isSeenOnAccount: false, isSeenInSession: false }),
    ).toBe(true);
  });

  it('should not show the tutorial once recorded on the account', () => {
    expect(
      shouldShowWelcomeTutorial({ isSeenOnAccount: true, isSeenInSession: false }),
    ).toBe(false);
  });

  it('should not show the tutorial again in the session even if the account was not updated', () => {
    expect(
      shouldShowWelcomeTutorial({ isSeenOnAccount: false, isSeenInSession: true }),
    ).toBe(false);
  });
});
