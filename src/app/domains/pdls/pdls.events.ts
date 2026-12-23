import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const pdlEvents = eventGroup({
  source: 'Pdl',
  events: {
    created: type<void>(),
    updated: type<void>(),
    deleted: type<void>(),
  },
});

export const pdlMutationEvents = [
  pdlEvents.created,
  pdlEvents.updated,
  pdlEvents.deleted,
];
