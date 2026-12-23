import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const createSiteEvents = eventGroup({
  source: 'CreateSite',
  events: {
    step1: type<void>(),
    step2: type<void>(),
    step3: type<void>(),
    step4: type<void>(),
    step5: type<void>(),
  },
});
