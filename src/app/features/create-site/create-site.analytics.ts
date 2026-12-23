import { provideAnalyticsTrackRules, trackOn } from '@core/analytics/analytics.token';
import { createSiteEvents } from './create-site.events';

const MODULE = 'sitesBatiments';

export function provideCreateSiteAnalytics() {
  return provideAnalyticsTrackRules(
    trackOn(createSiteEvents.step1, () => ({
      event: 'site_creation_step1',
      module: MODULE,
    })),
    trackOn(createSiteEvents.step2, () => ({
      event: 'site_creation_step2',
      module: MODULE,
    })),
    trackOn(createSiteEvents.step3, () => ({
      event: 'site_creation_step3',
      module: MODULE,
    })),
    trackOn(createSiteEvents.step4, () => ({
      event: 'site_creation_step4',
      module: MODULE,
    })),
    trackOn(createSiteEvents.step5, () => ({
      event: 'site_creation_step5',
      module: MODULE,
    })),
  );
}
