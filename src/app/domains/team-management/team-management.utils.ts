import {
  User,
  ModulePermissions,
  PERMISSION_ACTION,
  PERMISSION_MODULE,
  PermissionModule,
  USER_ROLE,
  UserPermissionsMap,
} from '@domains/authentication/authentication.models';
import { hasPermissions } from '@domains/authentication/permissions.utils';
import {
  AdminUser,
  AdminUserRole,
  GLOBAL_ROLE_KEY,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import { OP, TypeOP } from '@domains/op/op.models';
import { UserRoleOption } from '@shared/models/user-details.model';
import { isRecord } from '@shared/tools/record.utils';
import { TeamPermissionRow } from './team-permission.model';

export const MODULE_LABELS: Record<PermissionModule, string> = {
  sitesBatiments: 'Sites et bâtiments',
  energiesPdl: 'Énergies et points de livraisons',
  eclairagePublic: 'Éclairage public',
  flotteVehicules: 'Flotte de véhicules',
  gestionEquipe: 'Équipe & accès distants',
  gestionMandats: 'Gestion de mandats',
  administration: 'Administration',
};

export function isAdminRole(role: string | null): boolean {
  return role?.includes('admin') ?? false;
}

export function getUserRoleForOp(
  user: User,
  opId: string | null | undefined,
): string | null {
  if (!opId) {
    return null;
  }
  const roles: unknown = user.roles;

  if (Array.isArray(roles)) {
    return roles.find((role) => role.opId === opId)?.role ?? null;
  }
  if (!isRecord(roles)) {
    return null;
  }
  const entry = roles[opId];
  if (!isRecord(entry) || typeof entry['role'] !== 'string') {
    return null;
  }
  return entry['role'];
}

export function isCollectiviteAdmin(
  user: User | null | undefined,
  opId: string | null | undefined,
): boolean {
  if (!user) {
    return false;
  }
  return getUserRoleForOp(user, opId) === USER_ROLE.ADMIN;
}

export function canManageRemoteAccess(
  permissions: UserPermissionsMap | null | undefined,
  opId: string | null | undefined,
): boolean {
  return hasPermissions(
    permissions,
    PERMISSION_MODULE.GESTION_EQUIPE,
    PERMISSION_ACTION.READ,
    opId,
  );
}

export function toPermissionRows(
  role: string | null,
  roles: Record<string, ModulePermissions>,
  modules: PermissionModule[],
): TeamPermissionRow[] {
  const rolePermissions = role ? roles[role] : null;
  return modules.map((module) => {
    const actions = rolePermissions?.[module] ?? [];
    return {
      moduleLabel: MODULE_LABELS[module] ?? module,
      canView: actions.includes('read'),
      canEdit: actions.includes('write'),
      canDelete: actions.includes('delete'),
    };
  });
}

export function toRoleOption(role: string): UserRoleOption {
  const adminRole = isAdminRole(role);
  return {
    value: role,
    label: getUserRoleDisplayLabel(role),
    iconName: adminRole ? 'admin' : 'user',
    badgeColor: adminRole
      ? 'var(--other-coral-alpha-60)'
      : 'var(--other-lavender-alpha-60)',
  };
}

export function mapAdminUserToUser(user: AdminUser): User {
  const roles = Object.entries(user.roles)
    .filter(([, role]) => role !== undefined)
    .map(([opId, role]) => toUserRole(user.id, opId, role));

  return {
    id: user.id,
    email: user.email,
    isActive: user.isActive,
    isPending: user.isPending,
    created_at: user.createdAt,
    lastLoginAt: user.lastLoginAt ?? undefined,
    proconnectSiret: user.proconnectSiret,
    prenom: user.prenom,
    nom: user.nom,
    roles,
  };
}

function toUserRole(
  userId: string,
  opId: string,
  role: AdminUserRole,
): User['roles'][number] {
  const opDetail: OP | null = role.opDetail
    ? {
        id: opId,
        nom: role.opDetail.nom,
        typeOp: role.opDetail.typeOp,
        children: [],
      }
    : null;

  return {
    userId,
    opId: opId === GLOBAL_ROLE_KEY ? null : opId,
    role: role.role,
    opDetail,
    isInherited: role.isInherited,
  };
}

export const DUMMY_USERS: User[] = [
  {
    id: '2',
    prenom: 'Clara',
    nom: 'Martinez',
    email: 'clara.martinez@collectivite.fr',
    roles: [
      {
        opId: '1',
        role: USER_ROLE.USER_SITES_PDL,
        userId: '1',
        opDetail: {
          id: '1',
          nom: 'Collectivité 1',
          typeOp: TypeOP.COMMUNE,
          children: [],
        },
      },
    ],
    created_at: '',
    lastLoginAt: '',
    isActive: false,
    isPending: false,
    proconnectSiret: '',
  },
  {
    id: '1',
    prenom: 'Marc-André',
    nom: 'Beaumont',
    email: 'm.beaumont@collectivite.fr',
    roles: [
      {
        opId: '1',
        role: USER_ROLE.ADMIN,
        userId: '1',
        opDetail: {
          id: '1',
          nom: 'Collectivité 1',
          typeOp: TypeOP.COMMUNE,
          children: [],
        },
      },
    ],
    created_at: '',
    lastLoginAt: '',
    isActive: false,
    isPending: false,
    proconnectSiret: '',
  },
];
