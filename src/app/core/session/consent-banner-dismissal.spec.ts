import {
  clearConsentBannerDismissals,
  CONSENT_BANNER_DISMISSED_PDLS_KEY,
  dismissConsentBanner,
  dismissedConsentBannerPdlIds,
} from './consent-banner-dismissal';

describe('consent banner dismissal', () => {
  afterEach(() => {
    sessionStorage.removeItem(CONSENT_BANNER_DISMISSED_PDLS_KEY);
    clearConsentBannerDismissals();
  });

  it('should keep a closed PDL hidden without hiding the others', () => {
    dismissConsentBanner('pdl-1');

    expect(dismissedConsentBannerPdlIds().has('pdl-1')).toBe(true);
    expect(dismissedConsentBannerPdlIds().has('pdl-2')).toBe(false);
  });

  it('should forget the closed PDLs when the session ends', () => {
    dismissConsentBanner('pdl-1');

    clearConsentBannerDismissals();

    expect(dismissedConsentBannerPdlIds().has('pdl-1')).toBe(false);
    expect(sessionStorage.getItem(CONSENT_BANNER_DISMISSED_PDLS_KEY)).toBeNull();
  });
});
