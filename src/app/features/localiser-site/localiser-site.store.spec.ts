import type { Mock } from 'vitest';
import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Site } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import { AdresseSearchService } from './adresse-search.service';
import { LocaliserSiteStore } from './localiser-site.store';

describe('LocaliserSiteStore', () => {
  const mockSite = (id: string, nom: string, estNonLocalise = true): Site =>
    ({ id, nom, estNonLocalise }) as Site;

  let siteStoreMock: {
    sitesNotLocated: ReturnType<typeof signal<Site[]>>;
    update: Mock;
  };

  let adresseSearchServiceMock: {
    buildSearchQuery: Mock;
    geocodeCoords: WritableSignal<[number, number] | null>;
    setGeocodeQuery: Mock;
    setSearchQuery: Mock;
  };

  const setup = (
    options: {
      sites?: Site[];
    } = {},
  ) => {
    const { sites = [] } = options;

    siteStoreMock = {
      sitesNotLocated: signal(sites),
      update: vi.fn(),
    };

    adresseSearchServiceMock = {
      buildSearchQuery: vi.fn().mockReturnValue(null),
      geocodeCoords: signal<[number, number] | null>(null),
      setGeocodeQuery: vi.fn(),
      setSearchQuery: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        LocaliserSiteStore,
        { provide: SiteStore, useValue: siteStoreMock },
        { provide: AdresseSearchService, useValue: adresseSearchServiceMock },
      ],
    });

    return TestBed.inject(LocaliserSiteStore);
  };

  describe('initial state', () => {
    it('should have selectedSiteId at null', () => {
      const store = setup();
      expect(store.selectedSiteId()).toBeNull();
    });

    it('should have validatedSiteListEntities empty', () => {
      const store = setup();
      expect(store.validatedSiteListEntities()).toEqual([]);
    });
  });

  describe('nonLocatedSiteLength', () => {
    it('should return 0 when there are no sites', () => {
      const store = setup({ sites: [] });
      expect(store.nonLocatedSiteLength()).toBe(0);
    });

    it('should return the length of sitesNotLocated', () => {
      const store = setup({
        sites: [mockSite('s1', 'Site A'), mockSite('s2', 'Site B')],
      });
      expect(store.nonLocatedSiteLength()).toBe(2);
    });

    it('should update when sitesNotLocated changes', () => {
      const store = setup({ sites: [mockSite('s1', 'Site A')] });
      expect(store.nonLocatedSiteLength()).toBe(1);
      siteStoreMock.sitesNotLocated.set([
        mockSite('s1', 'Site A'),
        mockSite('s2', 'Site B'),
      ]);
      expect(store.nonLocatedSiteLength()).toBe(2);
    });
  });

  describe('siteList', () => {
    it('should return unlocated sites sorted by name', () => {
      const store = setup({ sites: [mockSite('s2', 'Zèbre'), mockSite('s1', 'Alpha')] });
      const names = store.siteList().map((s) => s.nom);
      expect(names).toEqual(['Alpha', 'Zèbre']);
    });

    it('should merge unlocated sites and validated sites', () => {
      const store = setup({ sites: [mockSite('s1', 'Alpha')] });
      expect(store.siteList().length).toBe(1);
    });
  });

  describe('selectSite', () => {
    it('should select a site', () => {
      const store = setup();
      store.selectSite('site-1');
      expect(store.selectedSiteId()).toBe('site-1');
      expect(store.expandedSiteId()).toBe('site-1');
    });

    it('should keep the site selected when the same site is selected again', () => {
      const store = setup();
      store.selectSite('site-1');
      store.selectSite('site-1');
      expect(store.selectedSiteId()).toBe('site-1');
    });

    it('should switch to another site when a different one is selected', () => {
      const store = setup();
      store.selectSite('site-1');
      store.selectSite('site-2');
      expect(store.selectedSiteId()).toBe('site-2');
    });

    it('should set selectedSiteId to null when called with null', () => {
      const store = setup();
      store.selectSite('site-1');
      store.selectSite(null);
      expect(store.selectedSiteId()).toBeNull();
      expect(store.expandedSiteId()).toBeNull();
    });
  });

  describe('expandSite', () => {
    it('should expand a site without selecting it on the map', () => {
      const store = setup();
      store.expandSite('site-1');
      expect(store.expandedSiteId()).toBe('site-1');
      expect(store.selectedSiteId()).toBeNull();
    });

    it('should clear map selection when expanding another site', () => {
      const store = setup();
      store.startPointingSite('site-1');
      store.expandSite('site-2');
      expect(store.expandedSiteId()).toBe('site-2');
      expect(store.selectedSiteId()).toBeNull();
    });
  });

  describe('collapseSite', () => {
    it('should collapse the expanded site without clearing pointing state', () => {
      const store = setup();
      store.expandSite('site-1');
      store.collapseSite();
      expect(store.expandedSiteId()).toBeNull();
      expect(store.selectedSiteId()).toBeNull();
    });
  });

  describe('startPointingSite', () => {
    it('should expand and select the site on the map', () => {
      const store = setup();
      store.startPointingSite('site-1');
      expect(store.expandedSiteId()).toBe('site-1');
      expect(store.selectedSiteId()).toBe('site-1');
    });
  });

  describe('saveLocalisation', () => {
    it('should call siteStore.update with the localisation', async () => {
      const store = setup();
      const localisation = {
        id: 'site-1',
        parcelles: ['940800000C0051'],
        adressePrincipale: { source: 'suggeree' as const, valeur: '94080_6160_00035' },
        emprise: null,
      };
      siteStoreMock.update.mockReturnValue(Promise.resolve({ status: 'error' }));
      await store.saveLocalisation(localisation);
      expect(siteStoreMock.update).toHaveBeenCalledWith({
        id: 'site-1',
        parcelles: ['940800000C0051'],
        emprise: null,
        adressePrincipale: '94080_6160_00035',
        adresseManuelle: null,
      });
    });

    it('should send a manual address separately from the BAN id', async () => {
      const store = setup();
      siteStoreMock.update.mockReturnValue(Promise.resolve({ status: 'error' }));
      await store.saveLocalisation({
        id: 'site-1',
        parcelles: ['940800000C0051'],
        adressePrincipale: { source: 'manuelle', valeur: '12 rue des Lilas' },
        emprise: null,
      });
      expect(siteStoreMock.update).toHaveBeenCalledWith({
        id: 'site-1',
        parcelles: ['940800000C0051'],
        emprise: null,
        adressePrincipale: null,
        adresseManuelle: '12 rue des Lilas',
      });
    });

    it('should add the site to validatedSiteList on success', async () => {
      const store = setup();
      const site = mockSite('site-1', 'Mon Site', false);
      const localisation = {
        id: 'site-1',
        parcelles: [],
        adressePrincipale: null,
        emprise: null,
      };
      siteStoreMock.update.mockReturnValue(
        Promise.resolve({ status: 'success', value: site }),
      );
      await store.saveLocalisation(localisation);
      expect(store.validatedSiteListEntities().length).toBe(1);
      expect(store.validatedSiteListEntities()[0].id).toBe('site-1');
    });

    it('should not add to validatedSiteList on error', async () => {
      const store = setup();
      const localisation = {
        id: 'site-1',
        parcelles: [],
        adressePrincipale: null,
        emprise: null,
      };
      siteStoreMock.update.mockReturnValue(Promise.resolve({ status: 'error' }));
      await store.saveLocalisation(localisation);
      expect(store.validatedSiteListEntities().length).toBe(0);
    });

    it('should return the mutation result', async () => {
      const store = setup();
      const localisation = {
        id: 'site-1',
        parcelles: [],
        adressePrincipale: null,
        emprise: null,
      };
      const expected = {
        status: 'success' as const,
        value: mockSite('site-1', 'Mon Site'),
      };
      siteStoreMock.update.mockReturnValue(Promise.resolve(expected));
      const result = await store.saveLocalisation(localisation);
      expect(result.status).toBe('success');
    });
  });
});
