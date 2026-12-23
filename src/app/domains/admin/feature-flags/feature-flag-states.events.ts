import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const featureFlagStateEvents = eventGroup({
  source: 'FeatureFlagState',
  events: {
    replaced: type<void>(),
    removed: type<void>(),
  },
});

export const featureFlagStateMutationEvents = [
  featureFlagStateEvents.replaced,
  featureFlagStateEvents.removed,
];
