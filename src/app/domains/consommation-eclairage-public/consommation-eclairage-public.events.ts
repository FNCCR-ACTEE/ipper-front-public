import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const consommationEclairagePublicEvents = eventGroup({
  source: 'ConsommationEclairagePublic',
  events: {
    created: type<void>(),
    updated: type<void>(),
  },
});
