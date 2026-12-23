import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const siteEvents = eventGroup({
  source: 'Site',
  events: {
    created: type<void>(),
    updated: type<{ siteId: string }>(),
    deleted: type<{ siteIds: string[] }>(),
    localised: type<void>(),
    verified: type<void>(),
    verificationBlocked: type<void>(),
  },
});

export const siteMutationEvents = [
  siteEvents.created,
  siteEvents.updated,
  siteEvents.deleted,
];

export const siteCartoEvents = [...siteMutationEvents, siteEvents.localised];
