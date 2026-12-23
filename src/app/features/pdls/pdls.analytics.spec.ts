import { TestBed } from '@angular/core/testing';
import { AnalyticsBridge } from '@core/analytics/analytics-bridge.service';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { pdlEvents } from '@domains/pdls/pdls.events';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { providePdlsAnalytics } from './pdls.analytics';

describe('providePdlsAnalytics', () => {
  let dispatcher: Dispatcher;
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [providePdlsAnalytics()] });

    trackedPayloads = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));

    TestBed.inject(AnalyticsBridge);
    dispatcher = TestBed.inject(Dispatcher);
  });

  afterEach(() => {
    subscription.unsubscribe();
  });

  it('should translate a business event into its analytics event', () => {
    dispatcher.dispatch(pdlEvents.created());

    expect(trackedPayloads).toEqual([{ event: 'pdl_created', module: 'energiesPdl' }]);
  });
});
