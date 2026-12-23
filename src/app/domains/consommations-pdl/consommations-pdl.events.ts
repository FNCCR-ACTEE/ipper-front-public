import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const consommationPdlEvents = eventGroup({
  source: 'ConsommationPdl',
  events: {
    created: type<void>(),
    updated: type<void>(),
  },
});
