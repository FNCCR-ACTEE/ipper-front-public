import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  CanDeactivateFn,
} from '@angular/router';
import { Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { AnalyticsEventPayload, analyticsEvents } from './analytics.events';
import {
  AbandonTrackable,
  injectAbandonTracker,
  trackAbandonGuard,
} from './track-abandon';

describe('trackAbandonGuard', () => {
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  const guard = trackAbandonGuard('site_creation_abandoned', 'sitesBatiments');

  function leaveTunnel(isAbandoned: boolean): boolean | unknown {
    const page: AbandonTrackable = { isAbandoned: () => isAbandoned };
    const snapshot = {} as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;

    return runInInjectionContext(TestBed.inject(Injector), () =>
      (guard as CanDeactivateFn<AbandonTrackable>)(page, snapshot, state, state),
    );
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});

    trackedPayloads = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));
  });

  afterEach(() => {
    subscription.unsubscribe();
  });

  it('should track the abandon when the tunnel is left unfinished', () => {
    leaveTunnel(true);

    expect(trackedPayloads).toEqual([
      { event: 'site_creation_abandoned', module: 'sitesBatiments' },
    ]);
  });

  it('should not track anything when the tunnel is not abandoned', () => {
    leaveTunnel(false);

    expect(trackedPayloads).toEqual([]);
  });

  it('should never block the navigation', () => {
    expect(leaveTunnel(true)).toBe(true);
    expect(leaveTunnel(false)).toBe(true);
  });
});

describe('injectAbandonTracker', () => {
  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({});

    trackedPayloads = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));
  });

  afterEach(() => {
    subscription.unsubscribe();
  });

  it('should track the abandon on each call', () => {
    const track = runInInjectionContext(TestBed.inject(Injector), () =>
      injectAbandonTracker({ event: 'filter_abandoned', module: 'sitesBatiments' }),
    );

    track();
    track();

    expect(trackedPayloads).toEqual([
      { event: 'filter_abandoned', module: 'sitesBatiments' },
      { event: 'filter_abandoned', module: 'sitesBatiments' },
    ]);
  });
});
