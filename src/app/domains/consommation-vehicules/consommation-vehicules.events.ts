import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const consommationVehiculesEvents = eventGroup({
  source: 'ConsommationVehicules',
  events: {
    created: type<void>(),
    updated: type<void>(),
  },
});
