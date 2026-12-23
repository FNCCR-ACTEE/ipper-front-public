import { RoleChoice, UserRole } from '@domains/authentication/authentication.models';
import { JourneyType, OP, TypeOP } from '@domains/op/op.models';

export interface UsersResponse {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: AdminUser[];
}

export interface AdminUser extends Record<string, unknown> {
  id: string;
  email: string;
  isActive: boolean;
  isPending: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  nombreConnexions: number;
  cguAcceptedAt: string | null;
  apiEntrepriseStatut: JourneyType | null;
  apiEntrepriseNom: string | null;
  proconnectSiret: string;
  prenom: string;
  nom: string;
  roles: Record<string, AdminUserRole>;
}

export const USER_ORGANISATION_TYPE_PRIVATE = 'private';

export interface UserOrganisation {
  nom: string | null;
  siret: string | null;
  siren: string | null;
  type: string | null;
}

export interface AdminUserRole {
  role: UserRole;
  isInherited: boolean;
  opDetail: {
    nom: string;
    typeOp: TypeOP;
  } | null;
}

export const GLOBAL_ROLE_KEY = 'global';

export interface AdminUsersState {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  selectedUser: AdminUser | null;
  exportLoading: boolean;
}

export interface UpdateUserPayload {
  isActive: boolean;
  roles: { opId: string | null; role: UserRole }[];
}

export interface UserRoleBatchItem {
  opId?: string;
  role: UserRole;
}

export interface UpdateUserRolesRequest {
  userId: string;
  roles: { opId: string; role: UserRole }[];
}

export interface DeleteUserRoleRequest {
  userId: string;
  role: RoleChoice;
}

export interface AddUserRoleRequest {
  userId: string;
  organisme: OP;
  role: UserRole;
  cascadeToDescendants: boolean;
}

export interface OrganismePublicTreeNode {
  id: string;
  nom: string;
  typeOp: TypeOP;
  role: UserRole;
  isInherited: boolean;
  children: OrganismePublicTreeNode[];
}

export interface UserRolesResponse {
  userId: string;
  organismes: OrganismePublicTreeNode[];
}
