import { provideAnalyticsTrackRules, trackOn } from '@core/analytics/analytics.token';
import { siteEvents } from '@domains/sites/sites.events';

const MODULE = 'sitesBatiments';

export function provideSitesAnalytics() {
  return provideAnalyticsTrackRules(
    trackOn(siteEvents.created, () => ({ event: 'site_created', module: MODULE })),
    trackOn(siteEvents.updated, () => ({ event: 'site_updated', module: MODULE })),
    trackOn(siteEvents.deleted, () => ({ event: 'site_deleted', module: MODULE })),
    trackOn(siteEvents.localised, () => ({ event: 'site_localised', module: MODULE })),
    trackOn(siteEvents.verified, () => ({ event: 'site_verified', module: MODULE })),
    trackOn(siteEvents.verificationBlocked, () => ({
      event: 'verification_blocked',
      module: MODULE,
    })),
  );
}
