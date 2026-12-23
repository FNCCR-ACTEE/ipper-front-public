import { TestBed } from '@angular/core/testing';
import { AnalyticsBridge } from '@core/analytics/analytics-bridge.service';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { siteEvents } from '@domains/sites/sites.events';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { provideSitesAnalytics } from './sites.analytics';

describe('provideSitesAnalytics', () => {
  let dispatcher: Dispatcher;
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideSitesAnalytics()] });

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
    dispatcher.dispatch(siteEvents.created());

    expect(trackedPayloads).toEqual([
      { event: 'site_created', module: 'sitesBatiments' },
    ]);
  });
});
