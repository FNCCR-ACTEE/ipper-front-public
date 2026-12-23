import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  PERMISSION_MODULE,
  User,
  USER_ROLE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OP, TypeOP } from '@domains/op/op.models';
import { OpStore } from '@domains/op/op.store';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { MonProfilStore } from './mon-profil.store';

const OP_ID = '213905234';

const USER = {
  id: 'u1',
  prenom: 'Jean',
  nom: 'Dupont',
  email: 'j.dupont@saumuragglo.com',
  createdAt: '2025-01-10T09:00:00Z',
  lastLoginAt: '2025-01-10T09:00:00Z',
  roles: { [OP_ID]: { role: USER_ROLE.ADMIN, isInherited: false, opDetail: null } },
} as unknown as User;

describe('MonProfilStore', () => {
  let store: InstanceType<typeof MonProfilStore>;
  const connectedUser = signal<User | null>(USER);
  const canViewAdministration = signal(false);

  beforeEach(() => {
    connectedUser.set(USER);
    canViewAdministration.set(false);

    TestBed.configureTestingModule({
      providers: [
        MonProfilStore,
        {
          provide: AuthenticationStore,
          useValue: {
            connectedUser,
            connectedUserInitials: signal('JD'),
            hasPermissions: () => canViewAdministration(),
          },
        },
        {
          provide: OpStore,
          useValue: {
            selectedOpId: signal(OP_ID),
            selectedOpData: signal<OP>({
              id: OP_ID,
              nom: 'Saumur Agglomération',
              typeOp: TypeOP.CA,
              children: [],
            }),
          },
        },
        {
          provide: UserPermissionsStore,
          useValue: {
            matrix: signal({
              roles: {},
              modules: [
                PERMISSION_MODULE.SITES_BATIMENTS,
                PERMISSION_MODULE.ADMINISTRATION,
              ],
              permissions: [],
            }),
          },
        },
      ],
    });
    store = TestBed.inject(MonProfilStore);
  });

  it('should show the connected user on the selected OP', () => {
    expect(store.profile()?.prenom).toBe('Jean');
    expect(store.initials()).toBe('JD');
    expect(store.collectivite()?.nom).toBe('Saumur Agglomération');
    expect(store.isAdmin()).toBe(true);
  });

  it('should hide the partner modules, and administration without its permission', () => {
    expect(store.permissionRows().map((row) => row.moduleLabel)).toEqual([
      'Sites et bâtiments',
    ]);

    canViewAdministration.set(true);

    expect(store.permissionRows().map((row) => row.moduleLabel)).toEqual([
      'Sites et bâtiments',
      'Administration',
    ]);
  });

  it('should show nothing before the user is loaded', () => {
    connectedUser.set(null);

    expect(store.profile()).toBeNull();
    expect(store.collectivite()).toBeNull();
    expect(store.permissionRows()).toEqual([]);
  });
});
