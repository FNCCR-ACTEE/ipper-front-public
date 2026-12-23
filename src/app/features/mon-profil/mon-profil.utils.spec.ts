import { getUserRoleDisplayLabel } from '@domains/admin/utilisateurs/utilisateurs.utils';
import { User, USER_ROLE } from '@domains/authentication/authentication.models';
import { OP, TypeOP } from '@domains/op/op.models';
import { isUserModule, PermissionsGrid, toProfileView } from './mon-profil.utils';

const OP_ID = '213905234';

const SAUMUR: OP = {
  id: OP_ID,
  nom: 'Saumur Agglomération',
  typeOp: TypeOP.CA,
  children: [],
};

const NO_PERMISSION = {
  sitesBatiments: [],
  energiesPdl: [],
  eclairagePublic: [],
  flotteVehicules: [],
  gestionEquipe: [],
  gestionMandats: [],
  administration: [],
};

const TODAY = new Date('2026-12-03T10:00:00Z');

const GRID: PermissionsGrid = {
  roles: {
    admin: { ...NO_PERMISSION, sitesBatiments: ['read', 'write', 'delete'] },
    reader: { ...NO_PERMISSION, sitesBatiments: ['read'] },
  },
  modules: ['sitesBatiments'],
};

function connectedUser(roles: Record<string, unknown>): User {
  return {
    id: 'u1',
    email: 'j.dupont@saumuragglo.com',
    isActive: true,
    isPending: false,
    createdAt: '2025-01-10T09:00:00Z',
    updatedAt: '2025-01-10T09:00:00Z',
    lastLoginAt: '2025-03-02T08:30:00Z',
    proconnectSiret: '21390523400010',
    prenom: 'Jean',
    nom: 'Dupont',
    roles,
  } as unknown as User;
}

describe('toProfileView', () => {
  it('should read the dates and the role of the selected OP from /auth/me', () => {
    const profile = toProfileView(
      connectedUser({
        [OP_ID]: {
          role: USER_ROLE.ADMIN,
          isInherited: false,
          opDetail: { nom: 'Saumur Agglomération', typeOp: TypeOP.CA },
        },
      }),
      SAUMUR,
      GRID,
      TODAY,
    );

    expect(profile.createdAtLabel).toBe('10/01/2025');
    expect(profile.lastLoginLabel).toBe('02/03/2025');
    expect(profile.collectivites).toEqual([
      {
        id: OP_ID,
        nom: 'Saumur Agglomération',
        siren: OP_ID,
        typeOp: TypeOP.CA,
        currentRole: USER_ROLE.ADMIN,
        displayRoleLabel: getUserRoleDisplayLabel(USER_ROLE.ADMIN),
        isAdminRole: true,
        permissionRows: [
          {
            moduleLabel: 'Sites et bâtiments',
            canView: true,
            canEdit: true,
            canDelete: true,
          },
        ],
      },
    ]);
  });

  it('should give a member the permissions of its own role', () => {
    const profile = toProfileView(
      connectedUser({
        [OP_ID]: { role: USER_ROLE.READER, isInherited: true, opDetail: null },
      }),
      SAUMUR,
      GRID,
      TODAY,
    );

    expect(profile.collectivites[0].isAdminRole).toBe(false);
    expect(profile.collectivites[0].permissionRows).toEqual([
      {
        moduleLabel: 'Sites et bâtiments',
        canView: true,
        canEdit: false,
        canDelete: false,
      },
    ]);
  });

  it('should fall back on the global role when the user has no role on the OP', () => {
    const profile = toProfileView(
      connectedUser({
        global: { role: USER_ROLE.IPPER_ADMIN, isInherited: false, opDetail: null },
      }),
      SAUMUR,
      GRID,
      TODAY,
    );

    expect(profile.collectivites[0].currentRole).toBe(USER_ROLE.IPPER_ADMIN);
  });

  it('should date the last login of today when /auth/me does not give it', () => {
    const user = connectedUser({});
    delete (user as unknown as { lastLoginAt?: string }).lastLoginAt;

    expect(toProfileView(user, SAUMUR, GRID, TODAY).lastLoginLabel).toBe('03/12/2026');
  });

  it('should list no collectivite without a selected OP', () => {
    expect(toProfileView(connectedUser({}), null, GRID, TODAY).collectivites).toEqual([]);
  });
});

describe('isUserModule', () => {
  it('should keep the modules of the user roles only', () => {
    expect(isUserModule('sitesBatiments')).toBe(true);
    expect(isUserModule('stats')).toBe(false);
  });
});
