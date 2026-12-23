import type { ObjectValues } from '@shared/tools/tools';
import { OP } from '../op/op.models';

export const USER_ROLE = {
  READER: 'reader',
  USER: 'editor',
  USER_SITES_PDL: 'editor_sites_pdl',
  USER_ECLAIRAGE_PDL: 'editor_eclairage_pdl',
  USER_VEHICULES: 'editor_vehicules',
  USER_SITES_PDL_ECLAIRAGE: 'editor_sites_pdl_eclairage',
  USER_SITES_PDL_VEHICULES: 'editor_sites_pdl_vehicules',
  ADMIN: 'admin',
  IPPER_EDITOR: 'ipper_editor',
  IPPER_ADMIN: 'ipper_admin',
} as const;
export type UserRole = ObjectValues<typeof USER_ROLE>;

export const GLOBAL_ROLES: readonly UserRole[] = [
  USER_ROLE.IPPER_EDITOR,
  USER_ROLE.IPPER_ADMIN,
];

export function isGlobalRole(role: string): boolean {
  return (GLOBAL_ROLES as readonly string[]).includes(role);
}

export interface RoleChoice {
  opId: string;
  role: UserRole;
  cascadeToDescendants?: boolean;
}

export interface FirstConnectionRequest {
  roleChoice: RoleChoice;
  cguAccepted: boolean;
}

export interface UserOrganismes {
  userId: string;
  organismes: OP[];
}

export interface UserRoleData {
  opId: string | null;
  role: UserRole;
  userId: string;
  opDetail: OP | null;
  isInherited?: boolean;
}

export interface User {
  id: string;
  email: string;
  isActive: boolean;
  isPending: boolean;
  created_at: string;
  lastLoginAt?: string;
  proconnectSiret: string;
  prenom: string;
  nom: string;
  roles: UserRoleData[];
  preferences?: UserPreferences;
}

export type UserPreferences = Record<string, boolean>;

export interface UserPreferencesResponse {
  preferences: UserPreferences;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  idTokenProconnect: string;
  expiresIn: number;
  user: User;
}

export interface InviteBatchResponse {
  total: number;
  queued: number;
  failedEmails: string[];
}

export enum InviteColleaguesStatus {
  SENT = 'sent',
  PARTIALLY_FAILED = 'partiallyFailed',
  UNAVAILABLE = 'unavailable',
  FAILED = 'failed',
  ABORTED = 'aborted',
}

export interface InviteColleaguesOutcome {
  status: InviteColleaguesStatus;
  sentCount: number;
  failedEmails: string[];
}

export const TOKEN_KEY = 'app_token';
export const TOKEN_EXPIRES_AT_KEY = 'app_token_expires_at';
export const REFRESH_TOKEN_KEY = 'app_refresh_token';

export const PERMISSION_MODULE = {
  SITES_BATIMENTS: 'sitesBatiments',
  ENERGIES_PDL: 'energiesPdl',
  ECLAIRAGE_PUBLIC: 'eclairagePublic',
  FLOTTE_VEHICULES: 'flotteVehicules',
  GESTION_EQUIPE: 'gestionEquipe',
  GESTION_MANDATS: 'gestionMandats',
  ADMINISTRATION: 'administration',
} as const;
export type PermissionModule = ObjectValues<typeof PERMISSION_MODULE>;

export const PERMISSION_ACTION = {
  READ: 'read',
  WRITE: 'write',
  DELETE: 'delete',
} as const;
export type PermissionAction = ObjectValues<typeof PERMISSION_ACTION>;

export const GLOBAL_PERMISSIONS_KEY = 'global';

export type ModulePermissions = Record<PermissionModule, PermissionAction[]>;

export interface OpPermissions extends ModulePermissions {
  isInherited: boolean;
}

export type UserPermissionsMap = Record<string, OpPermissions>;

export interface UserPermissionsResponse {
  userId: string;
  permissions: UserPermissionsMap;
}

export const MCP_LOGIN_ERROR_PARAM = 'mcp';

// Codes set by the backend when the MCP connector refuses a ProConnect identity
export const MCP_LOGIN_ERROR_MESSAGES: Record<string, string> = {
  'compte-inconnu':
    "Aucun compte IPPER pour cette identité ProConnect. Connectez-vous ici d'abord, puis relancez la connexion depuis votre assistant IA.",
  'compte-inactif':
    "Votre compte IPPER n'est pas encore activé. Une fois activé, relancez la connexion depuis votre assistant IA.",
};

export interface OrganismeExclu {
  siren: string;
  /** Absent du référentiel côté back : peut valoir `null`. */
  nom: string | null;
  email: string;
  message: string;
  /** `null` when the identity provider has no logout endpoint or is unreachable. */
  logoutUrl: string | null;
}

export const ORGANISME_EXCLU_ERROR_NAME = 'OrganismeExcluError';

export interface OrganismeExcluErrorBody {
  message: string;
  name: typeof ORGANISME_EXCLU_ERROR_NAME;
  status_code: 403;
  details: {
    siren: string;
    nom: string | null;
    email: string;
    logoutUrl: string | null;
  };
}
