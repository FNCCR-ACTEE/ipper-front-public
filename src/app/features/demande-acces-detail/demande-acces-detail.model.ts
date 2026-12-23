import { UserRole } from '@domains/authentication/authentication.models';
import { TeamPermissionRow } from '@domains/team-management/team-permission.model';
import { UserRoleOption } from '@shared/models/user-details.model';

export interface DemandeRattachementView {
  id: string;
  dateDemandeLabel: string;
  collectivite: string;
  siren: string;
  responsablePrenom: string | null;
  responsableNom: string | null;
  responsableEmail: string | null;
  contexteMission: string | null;
  selectedRole: UserRole;
  permissionRows: TeamPermissionRow[];
}

export type DemandeTraiteeStatut = 'accepted' | 'refused';

export interface DemandeTraiteeView {
  id: string;
  statut: DemandeTraiteeStatut;
  dateTraitementLabel: string;
  dateDemandeLabel: string;
  collectivite: string;
  siren: string;
  responsablePrenom: string | null;
  responsableNom: string | null;
  responsableEmail: string | null;
  contexteMission: string | null;
  role: UserRoleOption | null;
  motifRefus: string | null;
  permissionRows: TeamPermissionRow[];
}

export type DemandeDecisionResult = 'success' | 'error' | 'conflict' | 'ignored';
