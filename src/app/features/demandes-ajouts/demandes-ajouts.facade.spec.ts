import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { Mock } from 'vitest';
import { AdminSidebarStore } from '@features/admin-sidebar/admin-sidebar.store';
import { DEMANDES_AJOUTS_TABS } from './demandes-ajouts.model';
import { DemandesAjoutsFacade } from './demandes-ajouts.facade';
import { DemandesAjoutsTabsStore } from './demandes-ajouts-tabs.store';

describe('DemandesAjoutsFacade', () => {
  let facade: DemandesAjoutsFacade;
  let navigate: Mock;

  beforeEach(() => {
    navigate = vi.fn().mockName('Router.navigate').mockResolvedValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        DemandesAjoutsFacade,
        { provide: Router, useValue: { navigate } },
        {
          provide: AdminSidebarStore,
          useValue: {
            demandesPendingTotal: signal(8),
            demandesPendingCountByType: signal({ private: 3, public: 5 }),
          },
        },
      ],
    });
    facade = TestBed.inject(DemandesAjoutsFacade);
  });

  it('should expose the pending counters from the sidebar store', () => {
    expect(facade.pendingTotal()).toBe(8);
    expect(facade.pendingCountByType()).toEqual({ private: 3, public: 5 });
  });

  it('should default to the private tab', () => {
    expect(facade.activeTab()).toBe(DEMANDES_AJOUTS_TABS.PRIVES);
  });

  it('should navigate to the requested tab', () => {
    facade.goTo(DEMANDES_AJOUTS_TABS.PUBLICS);

    expect(navigate).toHaveBeenCalledWith([
      '/admin',
      'demandes-ajouts',
      DEMANDES_AJOUTS_TABS.PUBLICS,
    ]);
  });

  it('should not navigate when the tab is already active', () => {
    TestBed.inject(DemandesAjoutsTabsStore).setLastTab(DEMANDES_AJOUTS_TABS.PUBLICS);

    facade.goTo(DEMANDES_AJOUTS_TABS.PUBLICS);

    expect(navigate).not.toHaveBeenCalled();
  });
});
