import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const demandeAjoutEvents = eventGroup({
  source: 'DemandeCreationOp',
  events: {
    accepted: type<void>(),
    refused: type<void>(),
    failed: type<void>(),
  },
});

export const demandeAjoutMutationEvents = [
  demandeAjoutEvents.accepted,
  demandeAjoutEvents.refused,
];

export const demandeAjoutListEvents = [
  ...demandeAjoutMutationEvents,
  demandeAjoutEvents.failed,
];
