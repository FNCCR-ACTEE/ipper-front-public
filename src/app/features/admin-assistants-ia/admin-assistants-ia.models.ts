import {
  McpAuthorization,
  McpAuthorizationStatus,
  McpScope,
} from '@domains/admin/mcp-authorizations/mcp-authorizations.models';

export interface StatusBadge {
  color: string;
  icon: 'checkmark' | 'close';
}

export interface McpAuthorizationRow extends McpAuthorization {
  clientLabel: string;
  userLabel: string;
  scopeLabels: string[];
  statusLabel: string;
  statusBadge: StatusBadge;
}

// Connector name used when the backend does not expose one (older backend)
export const DEFAULT_CONNECTOR_NAME = 'ipper-oauth';

export const SCOPE_LABELS: Record<McpScope, string> = {
  lecture: 'Lecture',
  ecriture: 'Écriture',
};

export const STATUS_LABELS: Record<McpAuthorizationStatus, string> = {
  active: 'Active',
  revoked: 'Révoquée',
};

export const STATUS_BADGES: Record<McpAuthorizationStatus, StatusBadge> = {
  active: { color: 'var(--signal-success-alpha-20)', icon: 'checkmark' },
  revoked: { color: 'var(--signal-error-85)', icon: 'close' },
};
