import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const demandeAccesEvents = eventGroup({
  source: 'DemandeAcces',
  events: {
    accepted: type<void>(),
    refused: type<void>(),
    failed: type<void>(),
  },
});

export const demandeAccesMutationEvents = [
  demandeAccesEvents.accepted,
  demandeAccesEvents.refused,
];

export const demandeAccesListEvents = [
  ...demandeAccesMutationEvents,
  demandeAccesEvents.failed,
];
