import { TestBed } from '@angular/core/testing';
import { AnalyticsBridge } from '@core/analytics/analytics-bridge.service';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { provideCreateSiteAnalytics } from './create-site.analytics';
import { createSiteEvents } from './create-site.events';

describe('provideCreateSiteAnalytics', () => {
  let dispatcher: Dispatcher;
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideCreateSiteAnalytics()] });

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

  it('should translate each creation step into its analytics event', () => {
    dispatcher.dispatch(createSiteEvents.step1());
    dispatcher.dispatch(createSiteEvents.step2());
    dispatcher.dispatch(createSiteEvents.step3());
    dispatcher.dispatch(createSiteEvents.step4());
    dispatcher.dispatch(createSiteEvents.step5());

    expect(trackedPayloads).toEqual([
      { event: 'site_creation_step1', module: 'sitesBatiments' },
      { event: 'site_creation_step2', module: 'sitesBatiments' },
      { event: 'site_creation_step3', module: 'sitesBatiments' },
      { event: 'site_creation_step4', module: 'sitesBatiments' },
      { event: 'site_creation_step5', module: 'sitesBatiments' },
    ]);
  });
});
