import {
  AdminUserRole,
  GLOBAL_ROLE_KEY,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import { User } from '@domains/authentication/authentication.models';

// GET /auth/me returns roles keyed by opId or 'global', unlike the User.roles array type
type ConnectedUserRoles = Partial<Record<string, AdminUserRole>>;

export function getConnectedUserRoleLabel(
  user: User | null,
  opId: string | null,
): string | null {
  if (!user) {
    return null;
  }
  const roles = user.roles as unknown as ConnectedUserRoles;
  const role = (opId ? roles[opId] : undefined) ?? roles[GLOBAL_ROLE_KEY];
  return role ? getUserRoleDisplayLabel(role.role) : null;
}
