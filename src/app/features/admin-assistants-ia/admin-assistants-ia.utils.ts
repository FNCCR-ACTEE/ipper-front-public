import {
  McpAuthorization,
  McpScope,
} from '@domains/admin/mcp-authorizations/mcp-authorizations.models';
import {
  DEFAULT_CONNECTOR_NAME,
  McpAuthorizationRow,
  SCOPE_LABELS,
  STATUS_BADGES,
  STATUS_LABELS,
} from './admin-assistants-ia.models';

export function toMcpAuthorizationRow(
  authorization: McpAuthorization,
): McpAuthorizationRow {
  return {
    ...authorization,
    clientLabel: authorization.clientName?.trim() || authorization.clientId,
    userLabel: authorization.userName?.trim() || authorization.userEmail,
    // Older rows also stored ProConnect's login scopes: only the IPPER rights are shown.
    scopeLabels: (Object.keys(SCOPE_LABELS) as McpScope[])
      .filter((scope) => authorization.scopes.includes(scope))
      .map((scope) => SCOPE_LABELS[scope]),
    statusLabel: STATUS_LABELS[authorization.status] ?? authorization.status,
    statusBadge: STATUS_BADGES[authorization.status] ?? STATUS_BADGES.revoked,
  };
}

export function sortByLastAuthorizedDesc(
  authorizations: McpAuthorization[],
): McpAuthorization[] {
  return [...authorizations].sort(
    (a, b) =>
      new Date(b.lastAuthorizedAt).getTime() - new Date(a.lastAuthorizedAt).getTime(),
  );
}

export function buildClaudeCodeCommand(
  mcpUrl: string | null,
  connectorName: string | null | undefined,
): string {
  if (!mcpUrl) return '';
  return `claude mcp add --transport http ${connectorName ?? DEFAULT_CONNECTOR_NAME} ${mcpUrl}`;
}
