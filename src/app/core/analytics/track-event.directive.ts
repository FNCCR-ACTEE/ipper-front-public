import { Directive, inject, input } from '@angular/core';
import { Dispatcher } from '@ngrx/signals/events';
import { AnalyticsEventName, AnalyticsModule } from './analytics.event-names';
import { analyticsEvents } from './analytics.events';

@Directive({
  selector: '[ipperTrackEvent]',
  host: { '(click)': 'onClick()' },
})
export class TrackEventDirective {
  private readonly _dispatcher = inject(Dispatcher);

  readonly event = input.required<AnalyticsEventName>({ alias: 'ipperTrackEvent' });
  readonly trackModule = input<AnalyticsModule>();
  readonly trackParams = input<Record<string, unknown>>();

  protected onClick(): void {
    this._dispatcher.dispatch(
      analyticsEvents.track({
        event: this.event(),
        module: this.trackModule(),
        params: this.trackParams(),
      }),
    );
  }
}
