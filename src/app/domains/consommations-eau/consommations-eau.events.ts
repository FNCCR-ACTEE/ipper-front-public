import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const consommationEauEvents = eventGroup({
  source: 'ConsommationEau',
  events: {
    created: type<void>(),
    updated: type<void>(),
    deleted: type<void>(),
  },
});
