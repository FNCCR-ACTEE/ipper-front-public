import type { Mock } from 'vitest';
import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NavigationService, IpperRoutes } from '@core/navigation/navigation.service';
import { OpStore } from '@domains/op/op.store';
import { TypeOP } from '@domains/op/op.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { PopoverService } from '@shared/components/popover/popover.service';
import { SidebarStore } from '@features/sidebar/sidebar.store';
import { OpSelectorStore } from '@features/op-selector/op-selector.store';
import { MON_ESPACE_TABS } from '@features/mon-espace/mon-espace.model';

import { SidebarFacade } from './sidebar.facade';

describe('SidebarFacade', () => {
  let facade: SidebarFacade;
  let navigationSpy: {
    goTo: Mock;
    navigate: Mock;
    activatedRoute: WritableSignal<IpperRoutes>;
  };
  let logoutUseCaseMock: { execute: Mock };
  let popoverServiceMock: { close: Mock };
  let routerSpy: { navigate: Mock };
  let sidebarStoreMock: {
    minimized: ReturnType<typeof signal>;
    selectedOpColor: ReturnType<typeof signal>;
    connectedUserRoleLabel: ReturnType<typeof signal>;
    toggle: Mock;
  };
  let opStoreMock: {
    selectedOpAcronym: ReturnType<typeof signal>;
    selectedOpData: ReturnType<typeof signal>;
    selectedOpId: ReturnType<typeof signal>;
  };
  let opSelectorStoreMock: {
    open: Mock;
  };
  let hasPermissionsSpy: Mock;

  beforeEach(() => {
    sidebarStoreMock = {
      minimized: signal(false),
      selectedOpColor: signal('rgba(153, 216, 3, 0.46)'),
      connectedUserRoleLabel: signal('Administrateur'),
      toggle: vi.fn(),
    };

    opStoreMock = {
      selectedOpAcronym: signal('OP1'),
      selectedOpData: signal({
        id: '1',
        nom: 'Op Test',
        typeOp: TypeOP.COMMUNE,
        children: [],
      }),
      selectedOpId: signal('1'),
    };

    navigationSpy = {
      goTo: vi.fn().mockName('NavigationService.goTo'),
      navigate: vi.fn().mockName('NavigationService.navigate'),
      activatedRoute: signal(IpperRoutes.DASHBOARD),
    };

    opSelectorStoreMock = { open: vi.fn() };
    logoutUseCaseMock = {
      execute: vi.fn().mockName('LogoutUseCase.execute'),
    };
    logoutUseCaseMock.execute.mockReturnValue(Promise.resolve());
    popoverServiceMock = {
      close: vi.fn().mockName('PopoverService.close'),
    };
    routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
    };

    hasPermissionsSpy = vi.fn().mockReturnValue(false);

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthenticationStore,
          useValue: {
            connectedUserInitials: signal('JD'),
            connectedUser: signal({ prenom: 'John', nom: 'Doe' }),
            hasPermissions: hasPermissionsSpy,
          },
        },
        { provide: LogoutUseCase, useValue: logoutUseCaseMock },
        { provide: PopoverService, useValue: popoverServiceMock },
        { provide: Router, useValue: routerSpy },
        { provide: SidebarStore, useValue: sidebarStoreMock },
        { provide: OpStore, useValue: opStoreMock },
        { provide: NavigationService, useValue: navigationSpy },
        { provide: OpSelectorStore, useValue: opSelectorStoreMock },
      ],
    });

    facade = TestBed.inject(SidebarFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  describe('exposed properties', () => {
    it('should expose minimized from SidebarStore', () => {
      expect(facade.minimized()).toBe(false);
    });

    it('should expose selectedOpColor from SidebarStore', () => {
      expect(facade.selectedOpColor()).toBe('rgba(153, 216, 3, 0.46)');
    });

    it('should expose selectedOpAcronym from OpStore', () => {
      expect(facade.selectedOpAcronym()).toBe('OP1');
    });

    it('should expose selectedOp from OpStore', () => {
      expect(facade.selectedOp()).toEqual({
        id: '1',
        nom: 'Op Test',
        typeOp: TypeOP.COMMUNE,
        children: [],
      });
    });

    it('should expose the role label of the connected user from SidebarStore', () => {
      expect(facade.userRoleLabel()).toBe('Administrateur');
    });

    it('should expose activatedRoute from NavigationService', () => {
      expect(facade.activatedRoute()).toBe(IpperRoutes.DASHBOARD);
    });

    it('should mark Mon espace active only on its route', () => {
      expect(facade.isMonEspaceActive()).toBe(false);

      navigationSpy.activatedRoute.set(IpperRoutes.MON_ESPACE);

      expect(facade.isMonEspaceActive()).toBe(true);
    });
  });

  describe('canAccessAdmin', () => {
    it('should be true when the user can read the administration module', () => {
      hasPermissionsSpy.mockReturnValue(true);

      expect(facade.canAccessAdmin()).toBe(true);
      expect(hasPermissionsSpy).toHaveBeenCalledWith(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.READ,
        '1',
      );
    });

    it('should be false when the user cannot read the administration module', () => {
      hasPermissionsSpy.mockReturnValue(false);

      expect(facade.canAccessAdmin()).toBe(false);
    });
  });

  describe('goTo', () => {
    it('should delegate to NavigationService.goTo', () => {
      facade.goTo(IpperRoutes.SITES);

      expect(navigationSpy.goTo).toHaveBeenCalledWith(IpperRoutes.SITES);
    });

    it('should forward a custom string route', () => {
      facade.goTo('/admin');

      expect(navigationSpy.goTo).toHaveBeenCalledWith('/admin');
    });
  });

  describe('openMonEspace', () => {
    it('should close the account menu and open the requested tab', () => {
      facade.openMonEspace(MON_ESPACE_TABS.ORGANISME);

      expect(popoverServiceMock.close).toHaveBeenCalled();
      expect(navigationSpy.navigate).toHaveBeenCalledWith([
        IpperRoutes.MON_ESPACE,
        MON_ESPACE_TABS.ORGANISME,
      ]);
    });
  });

  describe('openAdmin', () => {
    it('should close the account menu and go to the administration', () => {
      facade.openAdmin();

      expect(popoverServiceMock.close).toHaveBeenCalled();
      expect(navigationSpy.goTo).toHaveBeenCalledWith('admin');
    });
  });

  describe('toggleSidebar', () => {
    it('should call SidebarStore.toggle', () => {
      facade.toggleSidebar();

      expect(sidebarStoreMock.toggle).toHaveBeenCalled();
    });
  });

  describe('openOpSelector', () => {
    it('should call OpSelectorStore.open', () => {
      facade.openOpSelector();

      expect(opSelectorStoreMock.open).toHaveBeenCalled();
    });
  });
});
