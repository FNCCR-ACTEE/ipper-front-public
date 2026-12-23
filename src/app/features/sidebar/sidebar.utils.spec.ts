import { User, USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import { getConnectedUserRoleLabel } from './sidebar.utils';

const userWithRoles = (roles: Record<string, UserRole>): User =>
  ({
    prenom: 'Ada',
    nom: 'Lovelace',
    roles: Object.fromEntries(
      Object.entries(roles).map(([key, role]) => [
        key,
        { role, isInherited: false, opDetail: null },
      ]),
    ),
  }) as unknown as User;

describe('getConnectedUserRoleLabel', () => {
  it('should return null without a connected user', () => {
    expect(getConnectedUserRoleLabel(null, 'op-1')).toBeNull();
  });

  it('should return the label of the role on the selected OP', () => {
    const user = userWithRoles({ 'op-1': USER_ROLE.ADMIN, 'op-2': USER_ROLE.READER });

    expect(getConnectedUserRoleLabel(user, 'op-2')).toBe('Lecteur');
  });

  it('should fall back to the global role when the user has no role on the OP', () => {
    const user = userWithRoles({ global: USER_ROLE.IPPER_ADMIN });

    expect(getConnectedUserRoleLabel(user, 'op-1')).toBe('Super Admin');
  });

  it('should prefer the role on the selected OP over the global role', () => {
    const user = userWithRoles({
      'op-1': USER_ROLE.ADMIN,
      global: USER_ROLE.IPPER_ADMIN,
    });

    expect(getConnectedUserRoleLabel(user, 'op-1')).toBe('Administrateur');
  });

  it('should return null when the user has no matching role', () => {
    const user = userWithRoles({ 'op-1': USER_ROLE.ADMIN });

    expect(getConnectedUserRoleLabel(user, 'op-2')).toBeNull();
  });
});
