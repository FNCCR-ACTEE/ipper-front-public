import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { Dispatcher } from '@ngrx/signals/events';
import { AnalyticsEventName, AnalyticsModule } from './analytics.event-names';
import { analyticsEvents } from './analytics.events';

export interface AbandonTrackable {
  isAbandoned(): boolean;
}

export function injectAbandonTracker({
  event,
  module,
}: {
  event: AnalyticsEventName;
  module?: AnalyticsModule;
}): () => void {
  const dispatcher = inject(Dispatcher);

  return () => dispatcher.dispatch(analyticsEvents.track({ event, module }));
}

export function trackAbandonGuard(
  event: AnalyticsEventName,
  module?: AnalyticsModule,
): CanDeactivateFn<AbandonTrackable> {
  return (component) => {
    if (component.isAbandoned()) {
      inject(Dispatcher).dispatch(analyticsEvents.track({ event, module }));
    }
    return true;
  };
}
