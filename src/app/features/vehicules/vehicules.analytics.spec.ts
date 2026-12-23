import { TestBed } from '@angular/core/testing';
import { AnalyticsBridge } from '@core/analytics/analytics-bridge.service';
import { AnalyticsEventPayload, analyticsEvents } from '@core/analytics/analytics.events';
import { consommationVehiculesEvents } from '@domains/consommation-vehicules/consommation-vehicules.events';
import { Dispatcher, Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { provideVehiculesAnalytics } from './vehicules.analytics';

describe('provideVehiculesAnalytics', () => {
  let dispatcher: Dispatcher;
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideVehiculesAnalytics()] });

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
    dispatcher.dispatch(consommationVehiculesEvents.created());

    expect(trackedPayloads).toEqual([
      { event: 'vehicles_consumption_saved', module: 'flotteVehicules' },
    ]);
  });
});
