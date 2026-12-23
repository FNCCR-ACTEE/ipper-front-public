import { provideAnalyticsTrackRules, trackOn } from '@core/analytics/analytics.token';
import { consommationVehiculesEvents } from '@domains/consommation-vehicules/consommation-vehicules.events';

const MODULE = 'flotteVehicules';

export function provideVehiculesAnalytics() {
  return provideAnalyticsTrackRules(
    trackOn(consommationVehiculesEvents.created, () => ({
      event: 'vehicles_consumption_saved',
      module: MODULE,
    })),
    trackOn(consommationVehiculesEvents.updated, () => ({
      event: 'vehicles_consumption_saved',
      module: MODULE,
    })),
  );
}
