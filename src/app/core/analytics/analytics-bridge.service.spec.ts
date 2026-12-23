import { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type } from '@ngrx/signals';
import { Dispatcher, eventGroup, Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { AnalyticsBridge } from './analytics-bridge.service';
import { AnalyticsEventPayload, analyticsEvents } from './analytics.events';
import { provideAnalyticsTrackRules, trackOn } from './analytics.token';

const businessEvents = eventGroup({
  source: 'BridgeSpec',
  events: {
    created: type<{
      id: string;
    }>(),
    updated: type<void>(),
    untracked: type<void>(),
  },
});

describe('AnalyticsBridge', () => {
  let subscription: Subscription;

  function setup(...providers: Provider[]) {
    TestBed.configureTestingModule({ providers });

    const trackedPayloads: AnalyticsEventPayload[] = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));

    TestBed.inject(AnalyticsBridge);

    return { dispatcher: TestBed.inject(Dispatcher), trackedPayloads };
  }

  afterEach(() => {
    subscription?.unsubscribe();
  });

  it('should translate a business event into an analytics event', () => {
    const { dispatcher, trackedPayloads } = setup(
      provideAnalyticsTrackRules(
        trackOn(businessEvents.updated, () => ({
          event: 'site_updated',
          module: 'sitesBatiments',
        })),
      ),
    );

    dispatcher.dispatch(businessEvents.updated());

    expect(trackedPayloads).toEqual([
      { event: 'site_updated', module: 'sitesBatiments' },
    ]);
  });

  it('should pass the business payload to the map function', () => {
    const { dispatcher, trackedPayloads } = setup(
      provideAnalyticsTrackRules(
        trackOn(businessEvents.created, ({ id }) => ({
          event: 'site_created',
          params: { id },
        })),
      ),
    );

    dispatcher.dispatch(businessEvents.created({ id: '42' }));

    expect(trackedPayloads).toEqual([{ event: 'site_created', params: { id: '42' } }]);
  });

  it('should skip the occurrence when the rule returns null', () => {
    const { dispatcher, trackedPayloads } = setup(
      provideAnalyticsTrackRules(
        trackOn(businessEvents.created, ({ id }) =>
          id === 'ignored' ? null : { event: 'site_created' },
        ),
      ),
    );

    dispatcher.dispatch(businessEvents.created({ id: 'ignored' }));
    expect(trackedPayloads).toEqual([]);

    dispatcher.dispatch(businessEvents.created({ id: 'kept' }));
    expect(trackedPayloads).toEqual([{ event: 'site_created' }]);
  });

  it('should not track a business event without a matching rule', () => {
    const { dispatcher, trackedPayloads } = setup(
      provideAnalyticsTrackRules(
        trackOn(businessEvents.updated, () => ({ event: 'site_updated' })),
      ),
    );

    dispatcher.dispatch(businessEvents.untracked());

    expect(trackedPayloads).toEqual([]);
  });

  it('should apply the rules registered by every feature', () => {
    const { dispatcher, trackedPayloads } = setup(
      provideAnalyticsTrackRules(
        trackOn(businessEvents.created, () => ({ event: 'site_created' })),
      ),
      provideAnalyticsTrackRules(
        trackOn(businessEvents.updated, () => ({ event: 'site_updated' })),
      ),
    );

    dispatcher.dispatch(businessEvents.created({ id: '1' }));
    dispatcher.dispatch(businessEvents.updated());

    expect(trackedPayloads).toEqual([
      { event: 'site_created' },
      { event: 'site_updated' },
    ]);
  });

  it('should start without error when no rule is registered', () => {
    const { dispatcher, trackedPayloads } = setup();

    dispatcher.dispatch(businessEvents.updated());

    expect(trackedPayloads).toEqual([]);
  });
});
