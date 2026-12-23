import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { McpAuthorizationsStore } from '@domains/admin/mcp-authorizations/mcp-authorizations.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ServerConfigApiService } from '@domains/authentication/server-config.api';
import { McpAuthorizationRow } from './admin-assistants-ia.models';
import {
  buildClaudeCodeCommand,
  sortByLastAuthorizedDesc,
  toMcpAuthorizationRow,
} from './admin-assistants-ia.utils';

export const AdminAssistantsIaStore = signalStore(
  withProps(() => ({
    _authorizationsStore: inject(McpAuthorizationsStore),
    _authStore: inject(AuthenticationStore),
    _config: inject(ServerConfigApiService),
  })),
  withComputed((store) => ({
    mcpUrl: store._config.mcpUrl,
    isConfigLoading: store._config.isLoading,
    isLoading: store._authorizationsStore.isLoading,
    error: store._authorizationsStore.error,
    // Global delete on the administration module (ipper_admin): sees and revokes every authorization
    canManageAll: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.DELETE,
        null,
      ),
    ),
    rows: computed<McpAuthorizationRow[]>(() =>
      sortByLastAuthorizedDesc(store._authorizationsStore.authorizations()).map(
        toMcpAuthorizationRow,
      ),
    ),
  })),
  withComputed((store) => ({
    claudeCodeCommand: computed(() =>
      buildClaudeCodeCommand(store.mcpUrl(), store._config.mcpConnectorName()),
    ),
    isEmpty: computed(
      () => !store.isLoading() && !store.error() && store.rows().length === 0,
    ),
  })),
);
