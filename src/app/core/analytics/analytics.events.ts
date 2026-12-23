import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';
import { AnalyticsEventName, AnalyticsModule } from './analytics.event-names';

export interface AnalyticsEventPayload {
  readonly event: AnalyticsEventName;
  readonly module?: AnalyticsModule;
  readonly params?: Record<string, unknown>;
}

export const analyticsEvents = eventGroup({
  source: 'Analytics',
  events: {
    track: type<AnalyticsEventPayload>(),
  },
});
