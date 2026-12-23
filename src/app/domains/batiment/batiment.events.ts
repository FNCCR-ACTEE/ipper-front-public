import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';
import { BatimentUpdatedPayload } from './batiment.model';

export const batimentEvents = eventGroup({
  source: 'Batiment',
  events: {
    updated: type<BatimentUpdatedPayload>(),
  },
});
