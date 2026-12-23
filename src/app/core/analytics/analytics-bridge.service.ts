import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { analyticsEvents } from './analytics.events';
import { ANALYTICS_TRACK_RULES } from './analytics.token';

@Injectable({ providedIn: 'root' })
export class AnalyticsBridge {
  private readonly _events = inject(Events);
  private readonly _dispatcher = inject(Dispatcher);
  private readonly _rules = (
    inject(ANALYTICS_TRACK_RULES, { optional: true }) ?? []
  ).flat();

  constructor() {
    for (const rule of this._rules) {
      this._events
        .on(rule.source)
        .pipe(takeUntilDestroyed())
        .subscribe((event) => {
          const payload = rule.map(event.payload);
          if (payload) {
            this._dispatcher.dispatch(analyticsEvents.track(payload));
          }
        });
    }
  }
}
