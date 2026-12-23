import {
  AdminUser,
  GLOBAL_ROLE_KEY,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import {
  ModulePermissions,
  PermissionModule,
  User,
} from '@domains/authentication/authentication.models';
import { OP } from '@domains/op/op.models';
import {
  isAdminRole,
  MODULE_LABELS,
  mapAdminUserToUser,
  toPermissionRows,
} from '@domains/team-management/team-management.utils';
import { UserCollectiviteView, UserDetailView } from '@shared/models/user-details.model';
import { formatShortDate } from '@shared/tools/tools';

export interface PermissionsGrid {
  roles: Record<string, ModulePermissions>;
  modules: PermissionModule[];
}

export function toProfileView(
  connectedUser: User,
  op: OP | null,
  grid: PermissionsGrid,
  today: Date,
): UserDetailView {
  const user = connectedUser as unknown as AdminUser;
  return {
    ...mapAdminUserToUser(user),
    lastLoginLabel: formatShortDate(user.lastLoginAt ?? today.toISOString()) ?? '-',
    createdAtLabel: formatShortDate(user.createdAt) ?? '-',
    collectivites: op ? [toProfileCollectivite(user, op, grid)] : [],
  };
}

function toProfileCollectivite(
  user: AdminUser,
  op: OP,
  grid: PermissionsGrid,
): UserCollectiviteView {
  const role = (user.roles[op.id] ?? user.roles[GLOBAL_ROLE_KEY])?.role ?? null;
  return {
    id: op.id,
    nom: op.nom,
    siren: op.id,
    typeOp: op.typeOp,
    currentRole: role,
    displayRoleLabel: getUserRoleDisplayLabel(role),
    isAdminRole: isAdminRole(role),
    permissionRows: toPermissionRows(role, grid.roles, grid.modules),
  };
}

export function isUserModule(module: string): module is PermissionModule {
  return module in MODULE_LABELS;
}
