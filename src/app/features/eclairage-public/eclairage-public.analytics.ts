import { provideAnalyticsTrackRules, trackOn } from '@core/analytics/analytics.token';
import { consommationEclairagePublicEvents } from '@domains/consommation-eclairage-public/consommation-eclairage-public.events';

const MODULE = 'eclairagePublic';

export function provideEclairagePublicAnalytics() {
  return provideAnalyticsTrackRules(
    trackOn(consommationEclairagePublicEvents.created, () => ({
      event: 'lighting_consumption_saved',
      module: MODULE,
    })),
    trackOn(consommationEclairagePublicEvents.updated, () => ({
      event: 'lighting_consumption_saved',
      module: MODULE,
    })),
  );
}
