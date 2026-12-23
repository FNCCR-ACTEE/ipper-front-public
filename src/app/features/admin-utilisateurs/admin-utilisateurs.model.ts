export interface UserTableRow extends Record<string, unknown> {
  id: string;
  lastLoginAt: string | null;
  fullName: string;
  nom: string;
  prenom: string;
  email: string;
  isPending: boolean;
  isActive: boolean;
  primaryOpLabel: string | null;
  opsOverflowCount: number;
  primaryRoleLabel: string | null;
  primaryRoleColor: string | null;
  rolesOverflowCount: number;
  opsOverflowTooltip: string;
  rolesOverflowTooltip: string;
  opsSirens: string;
  proconnectSiren: string | null;
  proconnectOrganisationName: string | null;
  organisationStatusLabel: string | null;
  organisationStatusColor: string | null;
  cguAcceptedAt: string | null;
  nombreConnexions: number;
}

export const PENDING_BADGE_COLOR = 'var(--signal-error-95)';
export const OVERFLOW_BADGE_COLOR = 'var(--surface-table-row-hover)';
