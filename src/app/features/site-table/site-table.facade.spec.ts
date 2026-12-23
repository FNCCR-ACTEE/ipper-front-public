import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { provideRouter, Router } from '@angular/router';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';

import { SortDirection } from '@shared/types/filter-sort.types';

import { SiteTableFacade } from './site-table.facade';
import { SiteTableStore } from './site-table.store';
import { SiteTableRow } from './site-table.model';

describe('SiteTableFacade', () => {
  const mockSiteRow: SiteTableRow = {
    id: 'site-1',
    nom: 'Site 1',
    op: 'op-1',
    commune: 'Paris',
    adresse: '1 Rue de la Paix',
    adresseManquante: false,
    notLocated: false,
    usage: 'mairie',
    niveauHpe: NiveauHpe.NonRenseigne,
    surface: 1000,
    consommation: null,
    isExpanded: false,
    isSubRow: false,
  };

  const mockBatimentRow: SiteTableRow = {
    id: 'bat-1',
    nom: 'Batiment 1',
    op: 'op-1',
    commune: 'Paris',
    adresse: '1 Rue de la Paix',
    adresseManquante: false,
    notLocated: false,
    usage: 'mairie',
    niveauHpe: null,
    surface: 500,
    consommation: null,
    isExpanded: false,
    isSubRow: true,
    siteId: 'site-1',
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthenticationStore,
          useValue: { connectedUserId: signal(null), hasPermissions: signal(true) },
        },
        provideRouter([]),
        SiteTableStore,
        SiteTableFacade,
      ],
    });

    const facade = TestBed.inject(SiteTableFacade);
    const store = TestBed.inject(SiteTableStore);
    const router = TestBed.inject(Router);

    return { facade, store, router };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('canWrite / isEditMode', () => {
    it('should expose the write permission of the store', () => {
      const { facade } = setup();

      expect(facade.canWrite()).toBe(true);
    });

    it('should expose the edit mode of the store', () => {
      const { facade, store } = setup();

      expect(facade.isEditMode()).toBe(false);

      store.enterEditMode();

      expect(facade.isEditMode()).toBe(true);
    });
  });

  describe('toggleBatiments', () => {
    it('should expand the site when it is not expanded', () => {
      const { facade, store } = setup();
      vi.spyOn(store, 'selectSite');

      facade.toggleBatiments('site-1');

      expect(store.selectSite).toHaveBeenCalledWith('site-1');
    });

    it('should collapse the site when it is already expanded', () => {
      const { facade, store } = setup();

      store.selectSite('site-1');
      vi.spyOn(store, 'closeExpandedSite');

      facade.toggleBatiments('site-1');

      expect(store.closeExpandedSite).toHaveBeenCalledWith('site-1');
    });
  });

  describe('openSite', () => {
    it('should navigate to the site page for a site row', () => {
      const { facade, router } = setup();
      vi.spyOn(router, 'navigate');

      (facade as { tableRows: unknown }).tableRows = signal([mockSiteRow]);
      facade.openSite(mockSiteRow.id);

      expect(router.navigate).toHaveBeenCalledWith([
        'app',
        'op-1',
        'sites',
        'site-1',
        'identite',
      ]);
    });

    it('should navigate with batiment query param for a sub row', () => {
      const { facade, router } = setup();
      vi.spyOn(router, 'navigate');

      (facade as { tableRows: unknown }).tableRows = signal([mockBatimentRow]);
      facade.openSite(mockBatimentRow.id);

      expect(router.navigate).toHaveBeenCalledWith([
        'app',
        'op-1',
        'sites',
        'site-1',
        'batiment',
        'bat-1',
      ]);
    });
  });

  describe('goToLocateSite', () => {
    it('should open the localisation page on the given site', () => {
      const { facade } = setup();
      const navigation = TestBed.inject(NavigationService);
      const navigateSpy = vi
        .spyOn(navigation, 'navigate')
        .mockImplementation(() => undefined);

      facade.goToLocateSite('site-1');

      expect(navigateSpy).toHaveBeenCalledWith(['localiser-sites'], {
        selectedSite: 'site-1',
      });
    });
  });

  describe('goToCreateSite', () => {
    it('should open the site creation page', () => {
      const { facade } = setup();
      const navigation = TestBed.inject(NavigationService);
      const goToSpy = vi.spyOn(navigation, 'goTo').mockImplementation(() => undefined);

      facade.goToCreateSite();

      expect(goToSpy).toHaveBeenCalledWith(IpperRoutes.SITE_CREATION);
    });
  });

  describe('setSimpleSorting', () => {
    it('should call deleteSorting when active is null', () => {
      const { facade, store } = setup();
      vi.spyOn(store, 'deleteSorting');

      facade.setSimpleSorting({ active: null, direction: 'asc' });

      expect(store.deleteSorting).toHaveBeenCalled();
    });

    it('should call setSorting with typed direction when active is set', () => {
      const { facade, store } = setup();
      vi.spyOn(store, 'setSorting');

      facade.setSimpleSorting({ active: 'Surface', direction: 'desc' });

      expect(store.setSorting).toHaveBeenCalledWith({
        active: 'Surface',
        direction: SortDirection.DESC,
      });
    });
  });
});
