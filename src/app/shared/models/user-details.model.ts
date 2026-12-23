import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import { User, UserRole } from '@domains/authentication/authentication.models';
import { TypeOP } from '@domains/op/op.models';
import type { TeamPermissionRow } from '@domains/team-management/team-permission.model';

export type { TeamPermissionRow };

export interface UserRoleOption extends SelectOption {
  value: string;
  iconName: 'admin' | 'user';
  badgeColor: string;
}

export interface CollectiviteEnfant {
  name: string;
  siren: string;
}

export interface UserCollectiviteView {
  id: string;
  nom: string;
  typeOp: TypeOP;
  siren: string;
  currentRole: UserRole | null;
  displayRoleLabel: string;
  isAdminRole: boolean;
  permissionRows: TeamPermissionRow[];
  collectivitesEnfant?: CollectiviteEnfant[];
}

export interface UserGeneralInfo {
  nom: string;
  prenom: string;
  email: string;
  createdAtLabel: string;
}

export interface OrganisationInfo {
  nom: string | null;
  siret: string | null;
  isPrivate: boolean;
}

export interface UserDetailView extends User {
  lastLoginLabel: string;
  createdAtLabel: string;
  collectivites: UserCollectiviteView[];
}
