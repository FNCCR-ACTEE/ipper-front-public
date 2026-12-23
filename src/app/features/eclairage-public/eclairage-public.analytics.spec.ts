import { TestBed } from '@angular/core/testing';
import { AnalyticsBridge } from '@core/analytics/analytics-bridge.service';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { consommationEclairagePublicEvents } from '@domains/consommation-eclairage-public/consommation-eclairage-public.events';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { provideEclairagePublicAnalytics } from './eclairage-public.analytics';

describe('provideEclairagePublicAnalytics', () => {
  let dispatcher: Dispatcher;
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideEclairagePublicAnalytics()] });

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
    dispatcher.dispatch(consommationEclairagePublicEvents.created());

    expect(trackedPayloads).toEqual([
      { event: 'lighting_consumption_saved', module: 'eclairagePublic' },
    ]);
  });
});
