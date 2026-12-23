import { InjectionToken, Provider } from '@angular/core';
import { EventCreator } from '@ngrx/signals/events';
import { AnalyticsEventPayload } from './analytics.events';

export interface AnalyticsTrackRule {
  readonly source: EventCreator<string, unknown>;
  readonly map: (payload: unknown) => AnalyticsEventPayload | null;
}

export const ANALYTICS_TRACK_RULES = new InjectionToken<AnalyticsTrackRule[][]>(
  'ANALYTICS_TRACK_RULES',
);

export function trackOn<P>(
  source: EventCreator<string, P>,
  map: (payload: P) => AnalyticsEventPayload | null,
): AnalyticsTrackRule {
  return { source, map } as AnalyticsTrackRule;
}

export function provideAnalyticsTrackRules(...rules: AnalyticsTrackRule[]): Provider {
  return { provide: ANALYTICS_TRACK_RULES, multi: true, useValue: rules };
}
