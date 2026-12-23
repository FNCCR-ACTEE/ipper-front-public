import { PERMISSION_MODULE, UserPermissionsMap } from './authentication.models';
import { hasPermissions } from './permissions.utils';

describe('hasPermissions', () => {
  const opId = '219400801';

  const emptyOpPermissions = {
    isInherited: false,
    sitesBatiments: [],
    energiesPdl: [],
    eclairagePublic: [],
    flotteVehicules: [],
    gestionEquipe: [],
    gestionMandats: [],
    administration: [],
  };

  it('should return false when permissions are null', () => {
    expect(hasPermissions(null, PERMISSION_MODULE.ADMINISTRATION, 'read', null)).toBe(
      false,
    );
  });

  it('should return false when permissions are undefined', () => {
    expect(
      hasPermissions(undefined, PERMISSION_MODULE.ADMINISTRATION, 'read', null),
    ).toBe(false);
  });

  it('should return true when action is granted globally', () => {
    const permissions: UserPermissionsMap = {
      global: { ...emptyOpPermissions, administration: ['read', 'write'] },
    };
    expect(
      hasPermissions(permissions, PERMISSION_MODULE.ADMINISTRATION, 'read', null),
    ).toBe(true);
  });

  it('should return true when action is granted op-scoped', () => {
    const permissions: UserPermissionsMap = {
      [opId]: { ...emptyOpPermissions, sitesBatiments: ['read', 'write'] },
    };
    expect(
      hasPermissions(permissions, PERMISSION_MODULE.SITES_BATIMENTS, 'write', opId),
    ).toBe(true);
  });

  it('should fall back to global permissions when op-scoped lacks the action', () => {
    const permissions: UserPermissionsMap = {
      global: { ...emptyOpPermissions, gestionEquipe: ['read'] },
      [opId]: { ...emptyOpPermissions, gestionEquipe: [] },
    };
    expect(
      hasPermissions(permissions, PERMISSION_MODULE.GESTION_EQUIPE, 'read', opId),
    ).toBe(true);
  });

  it('should return false when action is absent from both global and op-scoped', () => {
    const permissions: UserPermissionsMap = {
      global: { ...emptyOpPermissions, administration: ['read'] },
      [opId]: { ...emptyOpPermissions, sitesBatiments: ['read'] },
    };
    expect(
      hasPermissions(permissions, PERMISSION_MODULE.SITES_BATIMENTS, 'delete', opId),
    ).toBe(false);
  });

  it('should ignore op-scoped permissions when opId is null', () => {
    const permissions: UserPermissionsMap = {
      [opId]: { ...emptyOpPermissions, administration: ['read'] },
    };
    expect(
      hasPermissions(permissions, PERMISSION_MODULE.ADMINISTRATION, 'read', null),
    ).toBe(false);
  });

  it('should return false when the requested opId is not present in permissions', () => {
    const permissions: UserPermissionsMap = {
      [opId]: { ...emptyOpPermissions, sitesBatiments: ['read'] },
    };
    expect(
      hasPermissions(permissions, PERMISSION_MODULE.SITES_BATIMENTS, 'read', 'other-op'),
    ).toBe(false);
  });
});
