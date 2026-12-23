export type McpAuthorizationStatus = 'active' | 'revoked';

// Bounds what the assistant may attempt; the account roles then apply to each action
export type McpScope = 'lecture' | 'ecriture';

export interface McpAuthorization {
  id: string;
  userId: string;
  userEmail: string;
  userName: string | null;
  clientId: string;
  clientName: string | null;
  scopes: McpScope[];
  status: McpAuthorizationStatus;
  lastAuthorizedAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  revokedByUserId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}
