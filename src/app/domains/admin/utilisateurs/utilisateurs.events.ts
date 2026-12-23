import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const userRoleEvents = eventGroup({
  source: 'UserRole',
  events: {
    updated: type<void>(),
  },
});
