import {
  DEMANDE_ACCES_STATUT,
  DemandeAcces,
  DemandeAccesStatut,
} from '@domains/admin/demandes-acces/demandes-acces.models';
import { USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import {
  toPermissionRows,
  toRoleOption,
} from '@domains/team-management/team-management.utils';
import { UserPermissionsMatrixResponse } from '@domains/user-permissions/user-permissions.models';
import { formatShortDate } from '@shared/tools/tools';
import {
  DemandeRattachementView,
  DemandeTraiteeView,
} from './demande-acces-detail.model';

export function getDefaultDemandeRole(demande: DemandeAcces): UserRole {
  return (demande.role as UserRole | null) ?? USER_ROLE.USER;
}

export type ProcessedDemandeAcces = DemandeAcces & {
  statut: Exclude<DemandeAccesStatut, typeof DEMANDE_ACCES_STATUT.PENDING>;
};

export function isDemandeAlreadyProcessedOrUndefined(
  demande: DemandeAcces | undefined,
): demande is ProcessedDemandeAcces | undefined {
  return !demande || demande.statut !== DEMANDE_ACCES_STATUT.PENDING;
}

export function toDemandeRattachementView(
  demande: DemandeAcces,
  selectedRole: UserRole,
  matrix: Pick<UserPermissionsMatrixResponse, 'roles' | 'modules'>,
): DemandeRattachementView {
  return {
    id: demande.id,
    dateDemandeLabel: formatShortDate(demande.dateDemande) ?? '-',
    collectivite: demande.collectivite,
    siren: demande.siren,
    responsablePrenom: demande.responsablePrenom,
    responsableNom: demande.responsableNom,
    responsableEmail: demande.responsableEmail,
    contexteMission: demande.contexteMission,
    selectedRole,
    permissionRows: toPermissionRows(selectedRole, matrix.roles, matrix.modules),
  };
}

export function toDemandeTraiteeView(
  demande: ProcessedDemandeAcces,
  matrix: Pick<UserPermissionsMatrixResponse, 'roles' | 'modules'>,
): DemandeTraiteeView {
  const role =
    demande.statut === DEMANDE_ACCES_STATUT.ACCEPTED
      ? getDefaultDemandeRole(demande)
      : null;
  return {
    id: demande.id,
    statut: demande.statut,
    dateTraitementLabel: formatShortDate(demande.dateTraitement) ?? '-',
    dateDemandeLabel: formatShortDate(demande.dateDemande) ?? '-',
    collectivite: demande.collectivite,
    siren: demande.siren,
    responsablePrenom: demande.responsablePrenom,
    responsableNom: demande.responsableNom,
    responsableEmail: demande.responsableEmail,
    contexteMission: demande.contexteMission,
    role: role ? toRoleOption(role) : null,
    motifRefus: demande.motifRefus,
    permissionRows: role ? toPermissionRows(role, matrix.roles, matrix.modules) : [],
  };
}

export function sortByDateTraitementDesc<T extends Pick<DemandeAcces, 'dateTraitement'>>(
  demandes: T[],
): T[] {
  return [...demandes].sort((a, b) => {
    if (a.dateTraitement === b.dateTraitement) return 0;
    if (!a.dateTraitement) return -1;
    if (!b.dateTraitement) return 1;
    return b.dateTraitement.localeCompare(a.dateTraitement);
  });
}
