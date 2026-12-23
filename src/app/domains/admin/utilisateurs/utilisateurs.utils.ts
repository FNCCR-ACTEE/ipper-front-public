import { USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import { JourneyType } from '@domains/op/op.models';
import { OrganisationInfo, UserGeneralInfo } from '@shared/models/user-details.model';
import { formatShortDate } from '@shared/tools/tools';
import {
  AdminUser,
  USER_ORGANISATION_TYPE_PRIVATE,
  UserOrganisation,
} from './utilisateurs.models';

export const API_ENTREPRISE_STATUT_DISPLAY: Record<
  JourneyType,
  { label: string; color: string }
> = {
  known_op: { label: 'Public (connu)', color: 'var(--signal-success-95)' },
  public_op_external: { label: 'Public (inconnu)', color: 'var(--signal-warning-95)' },
  private_entity: { label: 'Privé', color: 'var(--other-lavender-alpha-60)' },
  not_found: { label: 'SIREN introuvable', color: 'var(--signal-error-95)' },
};

export const USER_ROLE_DISPLAY: Record<UserRole, { label: string; color: string }> = {
  [USER_ROLE.IPPER_ADMIN]: { label: 'Super Admin', color: 'var(--signal-warning-95)' },
  [USER_ROLE.IPPER_EDITOR]: {
    label: 'Editeur IPPER',
    color: 'var(--other-lavender-alpha-60)',
  },
  [USER_ROLE.ADMIN]: { label: 'Administrateur', color: 'var(--other-coral-alpha-60)' },
  [USER_ROLE.USER]: { label: 'Editeur', color: 'var(--other-lavender-alpha-60)' },
  [USER_ROLE.USER_SITES_PDL]: {
    label: 'Editeur Sites & PDL',
    color: 'var(--other-lavender-alpha-60)',
  },
  [USER_ROLE.USER_ECLAIRAGE_PDL]: {
    label: 'Editeur Eclairage public & PDL',
    color: 'var(--other-lavender-alpha-60)',
  },
  [USER_ROLE.USER_VEHICULES]: {
    label: 'Editeur Véhicules',
    color: 'var(--other-lavender-alpha-60)',
  },
  [USER_ROLE.USER_SITES_PDL_ECLAIRAGE]: {
    label: 'Editeur Sites & PDL & Eclairage public',
    color: 'var(--other-lavender-alpha-60)',
  },
  [USER_ROLE.USER_SITES_PDL_VEHICULES]: {
    label: 'Editeur Sites & PDL & Véhicules',
    color: 'var(--other-lavender-alpha-60)',
  },
  [USER_ROLE.READER]: { label: 'Lecteur', color: 'var(--other-lavender-alpha-60)' },
};

export function getUserRoleDisplayLabel(role: string | null): string {
  if (!role) {
    return '—';
  }
  return USER_ROLE_DISPLAY[role as UserRole]?.label ?? role;
}

export function getUserFullName(user: Pick<AdminUser, 'prenom' | 'nom'>): string {
  return `${user.prenom} ${user.nom}`;
}

export function toUserGeneralInfo(user: AdminUser): UserGeneralInfo {
  return {
    nom: user.nom,
    prenom: user.prenom,
    email: user.email,
    createdAtLabel: formatShortDate(user.createdAt) ?? '-',
  };
}

export function toOrganisationInfo(organisation: UserOrganisation): OrganisationInfo {
  return {
    nom: organisation.nom,
    siret: organisation.siret,
    isPrivate: organisation.type === USER_ORGANISATION_TYPE_PRIVATE,
  };
}
