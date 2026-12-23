import { provideAnalyticsTrackRules, trackOn } from '@core/analytics/analytics.token';
import { createPdlEvents } from './create-pdl.events';

const MODULE = 'energiesPdl';

export function provideCreatePdlAnalytics() {
  return provideAnalyticsTrackRules(
    trackOn(createPdlEvents.step1, () => ({
      event: 'pdl_creation_step1',
      module: MODULE,
    })),
    trackOn(createPdlEvents.step2, () => ({
      event: 'pdl_creation_step2',
      module: MODULE,
    })),
    trackOn(createPdlEvents.step3, () => ({
      event: 'pdl_creation_step3',
      module: MODULE,
    })),
    trackOn(createPdlEvents.step4, () => ({
      event: 'pdl_creation_step4',
      module: MODULE,
    })),
  );
}
