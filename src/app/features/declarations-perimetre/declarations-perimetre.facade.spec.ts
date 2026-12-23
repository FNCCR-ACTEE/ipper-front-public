import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Mock } from 'vitest';
import { NavigationService } from '@core/navigation/navigation.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AdminSidebarStore } from '@features/admin-sidebar/admin-sidebar.store';
import { DECLARATIONS_PERIMETRE_TABS } from './declarations-perimetre.model';
import { DeclarationsPerimetreFacade } from './declarations-perimetre.facade';
import { DeclarationsPerimetreTabsStore } from './declarations-perimetre-tabs.store';

describe('DeclarationsPerimetreFacade', () => {
  let facade: DeclarationsPerimetreFacade;
  let navigateAdmin: Mock;
  const canWriteAdministration = signal(false);

  beforeEach(() => {
    navigateAdmin = vi.fn().mockName('NavigationService.navigateAdmin');
    canWriteAdministration.set(false);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        DeclarationsPerimetreFacade,
        { provide: NavigationService, useValue: { navigateAdmin } },
        { provide: AuthenticationStore, useValue: { canWriteAdministration } },
        {
          provide: AdminSidebarStore,
          useValue: { verificationsAVerifierTotal: signal(4) },
        },
      ],
    });
    facade = TestBed.inject(DeclarationsPerimetreFacade);
  });

  it('should expose the "à vérifier" counter from the sidebar store', () => {
    expect(facade.aVerifierCount()).toBe(4);
  });

  it('should default to the verifications tab', () => {
    expect(facade.activeTab()).toBe(DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS);
  });

  it('should navigate to the requested tab', () => {
    facade.goTo(DECLARATIONS_PERIMETRE_TABS.IMPORT);

    expect(navigateAdmin).toHaveBeenCalledWith([
      'declarations-perimetre',
      DECLARATIONS_PERIMETRE_TABS.IMPORT,
    ]);
  });

  it('should not navigate when the tab is already active', () => {
    TestBed.inject(DeclarationsPerimetreTabsStore).setLastTab(
      DECLARATIONS_PERIMETRE_TABS.IMPORT,
    );

    facade.goTo(DECLARATIONS_PERIMETRE_TABS.IMPORT);

    expect(navigateAdmin).not.toHaveBeenCalled();
  });

  it('should expose the global administration write permission', () => {
    expect(facade.canWriteAdministration()).toBe(false);
    canWriteAdministration.set(true);
    expect(facade.canWriteAdministration()).toBe(true);
  });
});
