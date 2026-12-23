import { provideAnalyticsTrackRules, trackOn } from '@core/analytics/analytics.token';
import { consommationPdlEvents } from '@domains/consommations-pdl/consommations-pdl.events';
import { pdlEvents } from '@domains/pdls/pdls.events';

const MODULE = 'energiesPdl';

export function providePdlsAnalytics() {
  return provideAnalyticsTrackRules(
    trackOn(pdlEvents.created, () => ({ event: 'pdl_created', module: MODULE })),
    trackOn(consommationPdlEvents.created, () => ({
      event: 'pdl_consumption_saved',
      module: MODULE,
    })),
    trackOn(consommationPdlEvents.updated, () => ({
      event: 'pdl_consumption_saved',
      module: MODULE,
    })),
  );
}
