import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { User, USER_ROLE } from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';

import { SidebarStore } from './sidebar.store';

describe('SidebarStore', () => {
  let store: InstanceType<typeof SidebarStore>;
  let selectedOpData: WritableSignal<{ id: string; nom: string } | null>;
  let selectedOpId: WritableSignal<string | null>;
  let connectedUser: WritableSignal<User | null>;

  beforeEach(() => localStorage.clear());

  const setup = (opData: { id: string; nom: string } | null = null) => {
    selectedOpData = signal(opData);
    selectedOpId = signal(opData?.id ?? null);
    connectedUser = signal(null);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: OpStore,
          useValue: {
            selectedOpData,
            selectedOpId,
            selectedOpColor: signal('rgb(1, 2, 3, 0.6)'),
          },
        },
        { provide: AuthenticationStore, useValue: { connectedUser } },
      ],
    });

    store = TestBed.inject(SidebarStore);
  };

  describe('initial state', () => {
    it('should have minimized set to false', () => {
      setup();

      expect(store.minimized()).toBe(false);
    });
  });

  describe('toggle', () => {
    it('should set minimized to true when currently false', () => {
      setup();

      store.toggle();

      expect(store.minimized()).toBe(true);
    });

    it('should set minimized back to false when called twice', () => {
      setup();

      store.toggle();
      store.toggle();

      expect(store.minimized()).toBe(false);
    });
  });

  describe('selectedOpColor', () => {
    it('should expose the color of the selected op', () => {
      setup();

      expect(store.selectedOpColor()).toBe('rgb(1, 2, 3, 0.6)');
    });
  });

  describe('connectedUserRoleLabel', () => {
    it('should be null without a connected user', () => {
      setup({ id: 'op-1', nom: 'Alpha' });

      expect(store.connectedUserRoleLabel()).toBeNull();
    });

    it('should follow the role of the connected user on the selected OP', () => {
      setup({ id: 'op-1', nom: 'Alpha' });
      connectedUser.set({
        prenom: 'Ada',
        nom: 'Lovelace',
        roles: {
          'op-1': { role: USER_ROLE.ADMIN, isInherited: false, opDetail: null },
          'op-2': { role: USER_ROLE.READER, isInherited: false, opDetail: null },
        },
      } as unknown as User);

      expect(store.connectedUserRoleLabel()).toBe('Administrateur');

      selectedOpId.set('op-2');

      expect(store.connectedUserRoleLabel()).toBe('Lecteur');
    });
  });
});
