import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const verificationPerimetreEvents = eventGroup({
  source: 'VerificationPerimetre',
  events: {
    verified: type<string>(),
  },
});
