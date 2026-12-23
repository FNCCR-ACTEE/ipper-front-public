import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { analyticsEvents } from '@core/analytics/analytics.events';
import { Dispatcher } from '@ngrx/signals/events';
import { Subject } from 'rxjs';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Router,
          useValue: {
            events: new Subject(),
            routerState: { snapshot: { root: null } },
          },
        },
        {
          provide: AuthenticationStore,
          useValue: {
            connectedUserId: signal('user-1'),
            connectedUser: signal(null),
          },
        },
        {
          provide: OpStore,
          useValue: {
            selectedOpId: signal(null),
            selectedOpData: signal(undefined),
            opListEntities: signal([]),
          },
        },
      ],
    });

    TestBed.inject(AnalyticsService);

    return { dispatcher: TestBed.inject(Dispatcher) };
  }

  beforeEach(() => {
    window.dataLayer = undefined;
  });

  it('should push the tracked event as a clarity wrapper', () => {
    const { dispatcher } = setup();

    dispatcher.dispatch(analyticsEvents.track({ event: 'site_created' }));

    expect(window.dataLayer).toEqual([
      { event: 'clarity', clarityEvent: 'site_created' },
    ]);
  });

  it('should append to an already existing dataLayer', () => {
    window.dataLayer = [{ event: 'gtm.js' }];
    const { dispatcher } = setup();

    dispatcher.dispatch(analyticsEvents.track({ event: 'site_deleted' }));

    expect(window.dataLayer).toEqual([
      { event: 'gtm.js' },
      { event: 'clarity', clarityEvent: 'site_deleted' },
    ]);
  });
});
