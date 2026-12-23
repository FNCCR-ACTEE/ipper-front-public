import { effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import {
  SignalStoreFeature,
  SignalStoreFeatureResult,
  StateSignals,
  withHooks,
} from '@ngrx/signals';
import { EventCreator, EventInstance, Events } from '@ngrx/signals/events';

export interface StoreEvent<P = unknown> {
  subscribe(eventsService: Events): Observable<EventInstance<string, P>>;
  run(payload: P): void;
}

type AnyEventCreator = ((payload: never) => EventInstance<string, unknown>) & {
  type: string;
};

type PayloadOf<C extends AnyEventCreator> = ReturnType<C>['payload'];

export function on<P>(
  eventCreator: EventCreator<string, P>,
  handler: (payload: P) => void,
): StoreEvent<P>;
export function on<C extends AnyEventCreator>(
  eventCreators: C[],
  handler: (payload: PayloadOf<C>) => void,
): StoreEvent<PayloadOf<C>>;
export function on<P>(
  source: AnyEventCreator | AnyEventCreator[],
  handler: (payload: P) => void,
): StoreEvent<P> {
  const eventCreators = (Array.isArray(source) ? source : [source]) as EventCreator<
    string,
    P
  >[];
  return {
    subscribe: (eventsService) => eventsService.on(...eventCreators),
    run: handler,
  };
}

type EventsStore<Input extends SignalStoreFeatureResult> = StateSignals<Input['state']> &
  Input['props'] &
  Input['methods'];

export function withEvents<Input extends SignalStoreFeatureResult>(
  eventsFactory: (store: EventsStore<Input>) => StoreEvent[],
): SignalStoreFeature<Input> {
  return (store) => {
    const assembledStore = {
      ...store.stateSignals,
      ...store.props,
      ...store.methods,
    } as EventsStore<Input>;

    const events = eventsFactory(assembledStore);

    return withHooks({
      onInit() {
        const eventsService = inject(Events);
        events.forEach(({ subscribe, run }) => {
          const sig = toSignal(subscribe(eventsService));
          effect(() => {
            const event = sig();
            if (event !== undefined) {
              untracked(() => run(event.payload));
            }
          });
        });
      },
    })(store);
  };
}
