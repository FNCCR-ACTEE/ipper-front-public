import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WritableSignal, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { AdminSidebarComponent } from './admin-sidebar.component';
import { AdminRoutes, AdminSidebarFacade } from '../admin-sidebar.facade';

describe('AdminSidebarComponent', () => {
  let component: AdminSidebarComponent;
  let fixture: ComponentFixture<AdminSidebarComponent>;
  let mockFacade: {
    goTo: Mock;
    backToApp: Mock;
    toggleSidebar: Mock;
    logout: Mock;
    openApiDocs: Mock;
    openPartnerApiDocs: Mock;
    minimized: WritableSignal<boolean>;
    userInitials: WritableSignal<string>;
    user: WritableSignal<{ prenom: string; nom: string }>;
    activatedRoute: WritableSignal<AdminRoutes>;
    demandesAjoutsPendingCount: WritableSignal<number>;
    mcpAvailable: WritableSignal<boolean>;
    showApiKeys: WritableSignal<boolean>;
    verificationsAVerifierCount: WritableSignal<number>;
  };

  beforeEach(async () => {
    mockFacade = {
      goTo: vi.fn().mockName('AdminSidebarFacade.goTo'),
      backToApp: vi.fn().mockName('AdminSidebarFacade.backToApp'),
      toggleSidebar: vi.fn().mockName('AdminSidebarFacade.toggleSidebar'),
      logout: vi.fn().mockName('AdminSidebarFacade.logout'),
      openApiDocs: vi.fn().mockName('AdminSidebarFacade.openApiDocs'),
      openPartnerApiDocs: vi.fn().mockName('AdminSidebarFacade.openPartnerApiDocs'),
      minimized: signal(false),
      userInitials: signal('AB'),
      user: signal({ prenom: 'Admin', nom: 'User' }),
      activatedRoute: signal(AdminRoutes.UTILISATEURS),
      demandesAjoutsPendingCount: signal(8),
      mcpAvailable: signal(false),
      showApiKeys: signal(true),
      verificationsAVerifierCount: signal(0),
    };

    await TestBed.configureTestingModule({
      imports: [AdminSidebarComponent],
      providers: [{ provide: AdminSidebarFacade, useValue: mockFacade }],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminSidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call facade goTo when navigating', () => {
    component['goTo'](AdminRoutes.UTILISATEURS);
    expect(mockFacade.goTo).toHaveBeenCalledWith(AdminRoutes.UTILISATEURS);
  });

  it('should call facade toggleSidebar when toggling', () => {
    component['toggleSidebar']();
    expect(mockFacade.toggleSidebar).toHaveBeenCalled();
  });

  describe('déclarations de périmètre entry', () => {
    const findEntry = (): Element | null =>
      fixture.nativeElement.querySelector(
        '[aria-label="Aller aux déclarations de périmètre"]',
      );

    it('should be shown to every admin, without a badge when nothing is to verify', () => {
      expect(findEntry()).not.toBeNull();
      expect(findEntry()?.querySelector('.nav-badge')).toBeNull();
    });

    it('should display the number of requests to verify', () => {
      mockFacade.verificationsAVerifierCount.set(3);
      fixture.detectChanges();
      expect(findEntry()?.querySelector('.nav-badge')?.textContent).toContain('3');
    });

    it('should navigate to the perimeter declarations', () => {
      fixture.debugElement
        .query(By.css('[aria-label="Aller aux déclarations de périmètre"]'))
        .triggerEventHandler('clicked');
      expect(mockFacade.goTo).toHaveBeenCalledWith(AdminRoutes.DECLARATIONS_PERIMETRE);
    });
  });

  describe('clés API entry', () => {
    const findEntry = (): Element | null =>
      fixture.nativeElement.querySelector('[aria-label="Aller aux clés API"]');

    it('should be shown to a super admin', () => {
      expect(findEntry()).not.toBeNull();
    });

    it('should be hidden for the other admins', () => {
      mockFacade.showApiKeys.set(false);
      fixture.detectChanges();
      expect(findEntry()).toBeNull();
    });
  });

  describe('assistants IA entry', () => {
    const findEntry = (): Element | null =>
      fixture.nativeElement.querySelector('[aria-label="Aller aux assistants IA"]');

    it('should be hidden where the assistants cannot connect', () => {
      // GIVEN an environment without the OAuth connection of the assistants
      // WHEN the sidebar renders
      // THEN the entry is absent
      expect(findEntry()).toBeNull();
    });

    it('should be shown where the assistants can connect', () => {
      // GIVEN an environment with the OAuth connection of the assistants
      mockFacade.mcpAvailable.set(true);
      // WHEN the sidebar renders
      fixture.detectChanges();
      // THEN the entry is there and navigates to the tab
      expect(findEntry()).not.toBeNull();
    });
  });

  describe('profileActions menu', () => {
    it('should list both Swaggers, back-to-app then logout in order', () => {
      const labels = component['profileActions'].map((a) => a.label);
      expect(labels).toEqual([
        'Swagger API',
        'Swagger API partenaire',
        'Retourner vers IPPER',
        'Se déconnecter',
      ]);
    });

    it('should delegate the partner Swagger action to the facade', () => {
      const partnerAction = component['profileActions'].find(
        (a) => a.label === 'Swagger API partenaire',
      );
      partnerAction?.action();
      expect(mockFacade.openPartnerApiDocs).toHaveBeenCalled();
    });

    it('should delegate the Swagger action to the facade', () => {
      const swaggerAction = component['profileActions'].find(
        (a) => a.label === 'Swagger API',
      );
      swaggerAction?.action();
      expect(mockFacade.openApiDocs).toHaveBeenCalled();
    });

    it('should delegate the back-to-app action to the facade', () => {
      const backAction = component['profileActions'].find(
        (a) => a.label === 'Retourner vers IPPER',
      );
      backAction?.action();
      expect(mockFacade.backToApp).toHaveBeenCalled();
    });
  });
});
