import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const createPdlEvents = eventGroup({
  source: 'CreatePdl',
  events: {
    step1: type<void>(),
    step2: type<void>(),
    step3: type<void>(),
    step4: type<void>(),
  },
});
