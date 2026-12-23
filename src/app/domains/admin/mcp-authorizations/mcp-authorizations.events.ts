import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const mcpAuthorizationEvents = eventGroup({
  source: 'McpAuthorization',
  events: {
    revoked: type<void>(),
  },
});
