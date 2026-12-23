import { ApplicationRef, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import { UserPermissionsStore } from '@domains/user-permissions/user-permissions.store';
import { EMPTY_USER_PERMISSIONS_MATRIX } from '@domains/user-permissions/user-permissions.models';
import { AdminUserDetailsStore } from './admin-user-details.store';

describe('AdminUserDetailsStore', () => {
  it('should expose no child organisation instead of throwing when the roles tree API is in error', async () => {
    const getUserRolesTree = vi
      .fn()
      .mockName('UtilisateurStore.getUserRolesTree')
      .mockRejectedValue(new Error('500'));
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        AdminUserDetailsStore,
        {
          provide: UtilisateurStore,
          useValue: { entities: signal([]), getUserRolesTree },
        },
        { provide: OpStore, useValue: { selectedOpId: signal(null) } },
        {
          provide: UserPermissionsStore,
          useValue: {
            matrix: signal(EMPTY_USER_PERMISSIONS_MATRIX),
            getRoles: signal([]),
          },
        },
        { provide: AuthenticationStore, useValue: {} },
      ],
    });
    const store = TestBed.inject(AdminUserDetailsStore);

    store.setSelectedUserId('user-1');
    await TestBed.inject(ApplicationRef).whenStable();

    expect(getUserRolesTree).toHaveBeenCalledWith('user-1');
    expect(store.childrenByOpId()).toEqual({});
  });
});
