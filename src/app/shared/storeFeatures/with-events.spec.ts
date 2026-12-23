import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { signalStore, type, withMethods, withProps } from '@ngrx/signals';
import { Dispatcher, eventGroup } from '@ngrx/signals/events';

import { on, withEvents } from './with-events';

const testEvents = eventGroup({
  source: 'Test',
  events: {
    withPayload: type<{ id: string }>(),
    withoutPayload: type<void>(),
  },
});

describe('withEvents', () => {
  const setup = () => {
    const received: unknown[] = [];
    const watched = signal('a');
    let runs = 0;

    const TestStore = signalStore(
      withProps(() => ({ _watched: watched })),
      withMethods(() => ({
        record: (payload: unknown) => {
          received.push(payload);
        },
      })),
      withEvents((store) => [
        on(testEvents.withPayload, (payload) => {
          runs += 1;
          store._watched();
          store.record(payload);
        }),
        on(testEvents.withoutPayload, () => store.record('no payload')),
      ]),
    );

    TestBed.configureTestingModule({ providers: [TestStore] });
    TestBed.inject(TestStore);

    const dispatch = (event: Parameters<Dispatcher['dispatch']>[0]) => {
      TestBed.inject(Dispatcher).dispatch(event);
      TestBed.flushEffects();
    };

    return { received, watched, dispatch, runs: () => runs };
  };

  it('should pass the event payload to the handler', () => {
    const { received, dispatch } = setup();

    dispatch(testEvents.withPayload({ id: 'x' }));

    expect(received).toEqual([{ id: 'x' }]);
  });

  it('should accept a handler without parameter', () => {
    const { received, dispatch } = setup();

    dispatch(testEvents.withoutPayload());

    expect(received).toEqual(['no payload']);
  });

  it('should not re-run a handler when a signal it read changes', () => {
    const { watched, dispatch, runs } = setup();

    dispatch(testEvents.withPayload({ id: 'x' }));
    watched.set('b');
    TestBed.flushEffects();

    expect(runs()).toBe(1);
  });
});
