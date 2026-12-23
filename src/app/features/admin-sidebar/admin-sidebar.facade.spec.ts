import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { USER_ROLE } from '@domains/authentication/authentication.models';
import { MOCK_USER } from '@domains/authentication/authentication.mock';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ServerConfigApiService } from '@domains/authentication/server-config.api';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { PopoverService } from '@shared/components/popover/popover.service';
import { AdminSidebarStore } from './admin-sidebar.store';
import { AdminRoutes, AdminSidebarFacade } from './admin-sidebar.facade';

describe('AdminSidebarFacade', () => {
  let facade: AdminSidebarFacade;
  let mockRouter: { navigate: Mock; url: string; events: Observable<never> };
  let mockLogoutUseCase: { execute: Mock };
  let mockPopoverService: { close: Mock };
  let mockConfigService: { mcpUrl: ReturnType<typeof signal<string | null>> };
  let mockAdminSidebarStore: {
    minimized: ReturnType<typeof signal<boolean>>;
    demandesPendingTotal: ReturnType<typeof signal<number>>;
    verificationsAVerifierTotal: ReturnType<typeof signal<number>>;
    toggle: Mock;
  };

  beforeEach(() => {
    mockRouter = {
      navigate: vi.fn().mockName('Router.navigate'),
      url: '/admin/utilisateurs',
      events: of(),
    };
    mockLogoutUseCase = {
      execute: vi.fn().mockName('LogoutUseCase.execute'),
    };
    mockPopoverService = {
      close: vi.fn().mockName('PopoverService.close'),
    };
    mockConfigService = { mcpUrl: signal<string | null>(null) };
    mockAdminSidebarStore = {
      minimized: signal(false),
      demandesPendingTotal: signal(8),
      verificationsAVerifierTotal: signal(3),
      toggle: vi.fn().mockName('AdminSidebarStore.toggle'),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AdminSidebarFacade,
        AuthenticationStore,
        { provide: AdminSidebarStore, useValue: mockAdminSidebarStore },
        { provide: Router, useValue: mockRouter },
        { provide: LogoutUseCase, useValue: mockLogoutUseCase },
        { provide: PopoverService, useValue: mockPopoverService },
        { provide: ServerConfigApiService, useValue: mockConfigService },
      ],
    });

    facade = TestBed.inject(AdminSidebarFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  it('should expose the pending requests total for the menu badge', () => {
    expect(facade.demandesAjoutsPendingCount()).toBe(8);
  });

  it('should navigate to utilisateurs', () => {
    facade.goTo(AdminRoutes.UTILISATEURS);
    expect(mockRouter.navigate).toHaveBeenCalledWith([
      '/admin',
      AdminRoutes.UTILISATEURS,
    ]);
  });

  it("should navigate to demandes d'ajouts", () => {
    facade.goTo(AdminRoutes.DEMANDES_AJOUTS);
    expect(mockRouter.navigate).toHaveBeenCalledWith([
      '/admin',
      AdminRoutes.DEMANDES_AJOUTS,
    ]);
  });

  it('should navigate to the perimeter declarations', () => {
    facade.goTo(AdminRoutes.DECLARATIONS_PERIMETRE);
    expect(mockRouter.navigate).toHaveBeenCalledWith([
      '/admin',
      AdminRoutes.DECLARATIONS_PERIMETRE,
    ]);
  });

  it('should navigate to the assistants IA tab', () => {
    facade.goTo(AdminRoutes.ASSISTANTS_IA);
    expect(mockRouter.navigate).toHaveBeenCalledWith([
      '/admin',
      AdminRoutes.ASSISTANTS_IA,
    ]);
  });

  it('shows API keys when the session roles are a map with a super admin', () => {
    const auth = TestBed.inject(AuthenticationStore);
    expect(facade.showApiKeys()).toBe(false);

    auth.setLoginState({
      ...MOCK_USER,
      roles: {
        global: { role: USER_ROLE.IPPER_ADMIN },
        '219400801': { role: USER_ROLE.ADMIN },
      } as unknown as typeof MOCK_USER.roles,
    });

    expect(facade.showApiKeys()).toBe(true);
  });

  it('hides API keys when the role map has no super admin', () => {
    TestBed.inject(AuthenticationStore).setLoginState({
      ...MOCK_USER,
      roles: {
        '219400801': { role: USER_ROLE.ADMIN },
      } as unknown as typeof MOCK_USER.roles,
    });

    expect(facade.showApiKeys()).toBe(false);
  });

  it('shows API keys when roles are a list containing the super admin', () => {
    TestBed.inject(AuthenticationStore).setLoginState(MOCK_USER);
    expect(facade.showApiKeys()).toBe(true);
  });

  it('should hide the assistants IA tab where the connection is disabled', () => {
    // GIVEN a configuration without MCP URL (default mock)
    // THEN the tab is not available
    expect(facade.mcpAvailable()).toBe(false);
  });

  it('should show the assistants IA tab where the connection is enabled', () => {
    // GIVEN a configuration with the MCP URL of the environment
    // WHEN the configuration is loaded
    mockConfigService.mcpUrl.set('https://dev.ipper.fr/api/mcp');
    // THEN the tab is available
    expect(facade.mcpAvailable()).toBe(true);
  });

  it('should expose the "à vérifier" total for the menu badge', () => {
    expect(facade.verificationsAVerifierCount()).toBe(3);
  });

  it('should navigate back to app', () => {
    facade.backToApp();
    expect(mockPopoverService.close).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
  });

  it('should toggle the sidebar through the store', () => {
    facade.toggleSidebar();
    expect(mockAdminSidebarStore.toggle).toHaveBeenCalled();
  });

  it('should logout and close popover', () => {
    facade.logout();
    expect(mockPopoverService.close).toHaveBeenCalled();
    expect(mockLogoutUseCase.execute).toHaveBeenCalled();
  });
});
