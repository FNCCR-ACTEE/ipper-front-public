import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Mock } from 'vitest';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { MON_ESPACE_TABS } from './mon-espace.model';
import { MonEspaceFacade } from './mon-espace.facade';

describe('MonEspaceFacade', () => {
  let facade: MonEspaceFacade;
  let navigate: Mock;
  const currentUrl = signal('/app/op-1/mon-espace/profil');

  beforeEach(() => {
    navigate = vi.fn().mockName('NavigationService.navigate');
    currentUrl.set('/app/op-1/mon-espace/profil');

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MonEspaceFacade,
        {
          provide: NavigationService,
          useValue: {
            navigate,
            isRouteActive: (route: string[]) => currentUrl().includes(route.join('/')),
          },
        },
      ],
    });
    facade = TestBed.inject(MonEspaceFacade);
  });

  it('should mark the profil tab active on the profil URL', () => {
    expect(facade.activeTab()).toBe(MON_ESPACE_TABS.PROFIL);
  });

  it('should mark the organisme tab active on the organisme URL', () => {
    currentUrl.set('/app/op-1/mon-espace/organisme');

    expect(facade.activeTab()).toBe(MON_ESPACE_TABS.ORGANISME);
  });

  it('should navigate to the requested tab', () => {
    facade.goTo(MON_ESPACE_TABS.ORGANISME);

    expect(navigate).toHaveBeenCalledWith([
      IpperRoutes.MON_ESPACE,
      MON_ESPACE_TABS.ORGANISME,
    ]);
  });

  it('should not navigate when the tab is already active', () => {
    facade.goTo(MON_ESPACE_TABS.PROFIL);

    expect(navigate).not.toHaveBeenCalled();
  });
});
