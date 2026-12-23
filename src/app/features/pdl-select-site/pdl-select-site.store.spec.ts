import { TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';

import { SiteStore } from '@domains/sites/sites.store';
import { Site } from '@domains/sites/sites.models';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { PdlSelectSiteStore } from './pdl-select-site.store';

describe('PdlSelectSiteStore', () => {
  let mockEntityMap: WritableSignal<Record<string, Site>>;
  let mockEntities: WritableSignal<Site[]>;
  let mockLoading: WritableSignal<boolean>;

  beforeEach(() => {
    TestBed.resetTestingModule();
  });

  const createSite = (overrides: Partial<Site> = {}): Site => ({
    id: 'site-1',
    opId: 'op-1',
    nom: 'Site Test',
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
            [0, 0],
          ],
        ],
      ],
    },
    estVerifie: false,
    surfaceTotale: 1000,
    usagePrincipal: 'administratif',
    adresseManuelle: null,
    adressePrincipale: {
      cleInteropBan: 'ban-1',
      codeInsee: '75001',
      codePostal: '75001',
      nomCommune: 'Paris',
      nomVoie: 'Rue de Rivoli',
      numero: 1,
      rep: '',
    },
    estNonLocalise: false,
    adresseImport: null,
    niveauHpe: NiveauHpe.NonAtteint,
    estIncomplet: false,
    parcellesImport: null,
    surfacesManquantes: 0,
    parcelles: [],
    pdls: [],
    ...overrides,
  });

  const sitesToEntityMap = (sites: Site[]): Record<string, Site> =>
    Object.fromEntries(sites.map((s) => [s.id, s]));

  const setup = (sites: Site[] = [], loading = false) => {
    mockEntityMap = signal(sitesToEntityMap(sites));
    mockEntities = signal(sites);
    mockLoading = signal(loading);

    TestBed.configureTestingModule({
      providers: [
        PdlSelectSiteStore,
        {
          provide: SiteStore,
          useValue: {
            entityMap: mockEntityMap,
            entities: mockEntities,
            isLoading: mockLoading,
          },
        },
      ],
    });

    return TestBed.inject(PdlSelectSiteStore);
  };

  describe('initial state', () => {
    it('should have empty searchQuery', () => {
      const store = setup();

      expect(store.searchQuery()).toBe('');
    });

    it('should have scrollToSelected set to true', () => {
      const store = setup();

      expect(store.scrollToSelected()).toBe(true);
    });
  });

  describe('computed: isSitesLoading', () => {
    it('should reflect loading state from SiteStore', () => {
      const store = setup([], true);

      expect(store.isSitesLoading()).toBe(true);

      mockLoading.set(false);
      expect(store.isSitesLoading()).toBe(false);
    });
  });

  describe('computed: allSites', () => {
    it('should transform sites to PdlSelectSite format', async () => {
      const site = createSite({
        id: 'site-1',
        nom: 'Mon Site',
        usagePrincipal: 'administratif',
        surfaceTotale: 500,
        adressePrincipale: {
          cleInteropBan: 'ban-1',
          codeInsee: '75001',
          codePostal: '75001',
          nomCommune: 'Paris',
          nomVoie: 'Avenue des Champs',
          numero: 10,
          rep: '',
        },
      });
      const store = setup([site]);

      const result = store.allSites();

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'site-1',
        nom: 'Mon Site',
        commune: 'Paris (75001)',
        adresse: '10, Avenue des Champs 75001 Paris',
        usagePrincipal: 'administratif',
        surfacePlancher: 500,
        consommationFinaleMoyenne: 0,
        pdlIdentifiers: [],
      });
    });

    it('should filter out sites without nom', async () => {
      const sites = [
        createSite({ id: '1', nom: 'Site avec nom' }),
        createSite({ id: '2', nom: '' }),
        createSite({ id: '3', nom: 'Autre site' }),
      ];
      const store = setup(sites);

      const result = store.allSites();

      expect(result).toHaveLength(2);
      expect(result.map((s) => s.id)).toEqual(['1', '3']);
    });

    it('should handle sites without adressePrincipale', () => {
      const site = createSite({
        id: 'site-1',
        nom: 'Site sans adresse',
        adressePrincipale: null as unknown as Site['adressePrincipale'],
      });
      const store = setup([site]);

      const result = store.allSites();

      expect(result[0].commune).toBeNull();
      expect(result[0].adresse).toBe('');
    });
  });

  describe('computed: filteredSites', () => {
    it('should return all sites when searchQuery is empty', async () => {
      const sites = [
        createSite({ id: '1', nom: 'Site A' }),
        createSite({ id: '2', nom: 'Site B' }),
      ];
      const store = setup(sites);

      expect(store.filteredSites()).toHaveLength(2);
    });

    it('should filter sites by nom', async () => {
      const sites = [
        createSite({ id: '1', nom: 'Mairie' }),
        createSite({ id: '2', nom: 'Ecole' }),
        createSite({ id: '3', nom: 'Gymnase' }),
      ];
      const store = setup(sites);

      store.setSearchQuery('mairie');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].nom).toBe('Mairie');
    });

    it('should filter sites by commune', async () => {
      const sites = [
        createSite({
          id: '1',
          nom: 'Site 1',
          adressePrincipale: {
            cleInteropBan: '',
            codeInsee: '',
            codePostal: '75001',
            nomCommune: 'Paris',
            nomVoie: '',
            numero: 1,
            rep: '',
          },
        }),
        createSite({
          id: '2',
          nom: 'Site 2',
          adressePrincipale: {
            cleInteropBan: '',
            codeInsee: '',
            codePostal: '69001',
            nomCommune: 'Lyon',
            nomVoie: '',
            numero: 1,
            rep: '',
          },
        }),
      ];
      const store = setup(sites);

      store.setSearchQuery('lyon');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].id).toBe('2');
    });

    it('should filter sites by adresse', async () => {
      const sites = [
        createSite({
          id: '1',
          nom: 'Site 1',
          adressePrincipale: {
            cleInteropBan: '',
            codeInsee: '',
            codePostal: '75001',
            nomCommune: 'Paris',
            nomVoie: 'Rue de la Paix',
            numero: 1,
            rep: '',
          },
        }),
        createSite({
          id: '2',
          nom: 'Site 2',
          adressePrincipale: {
            cleInteropBan: '',
            codeInsee: '',
            codePostal: '75002',
            nomCommune: 'Paris',
            nomVoie: 'Avenue Montaigne',
            numero: 1,
            rep: '',
          },
        }),
      ];
      const store = setup(sites);

      store.setSearchQuery('montaigne');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].id).toBe('2');
    });

    it('should filter sites by usagePrincipal', async () => {
      const sites = [
        createSite({ id: '1', nom: 'Site 1', usagePrincipal: 'administratif' }),
        createSite({ id: '2', nom: 'Site 2', usagePrincipal: 'ecole' }),
        createSite({ id: '3', nom: 'Site 3', usagePrincipal: 'equipement_sportif' }),
      ];
      const store = setup(sites);

      store.setSearchQuery('ecole');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].id).toBe('2');
    });

    it('should filter sites by pdlIdentifier', async () => {
      const sites = [
        createSite({
          id: '1',
          nom: 'Site 1',
          pdls: [{ id: 'pdl-1', pdlIdentifier: 'CCC123456789PRM' }],
        }),
        createSite({
          id: '2',
          nom: 'Site 2',
          pdls: [{ id: 'pdl-2', pdlIdentifier: 'DDD987654321PRM' }],
        }),
        createSite({ id: '3', nom: 'Site 3', pdls: [] }),
      ];
      const store = setup(sites);

      store.setSearchQuery('CCC123456789PRM');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].id).toBe('1');
    });

    it('should filter sites by partial pdlIdentifier', async () => {
      const sites = [
        createSite({
          id: '1',
          nom: 'Site 1',
          pdls: [{ id: 'pdl-1', pdlIdentifier: 'CCC123456789PRM' }],
        }),
        createSite({
          id: '2',
          nom: 'Site 2',
          pdls: [{ id: 'pdl-2', pdlIdentifier: 'DDD987654321PRM' }],
        }),
      ];
      const store = setup(sites);

      store.setSearchQuery('123456');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].id).toBe('1');
    });

    it('should return multiple sites when they share the same pdlIdentifier pattern', async () => {
      const sites = [
        createSite({
          id: '1',
          nom: 'Site 1',
          pdls: [{ id: 'pdl-1', pdlIdentifier: 'AAA123456789PRM' }],
        }),
        createSite({
          id: '2',
          nom: 'Site 2',
          pdls: [{ id: 'pdl-2', pdlIdentifier: 'BBB123456789PRM' }],
        }),
        createSite({
          id: '3',
          nom: 'Site 3',
          pdls: [{ id: 'pdl-3', pdlIdentifier: 'CCC999999999PRM' }],
        }),
      ];
      const store = setup(sites);

      store.setSearchQuery('123456789');

      expect(store.filteredSites()).toHaveLength(2);
      expect(store.filteredSites().map((s) => s.id)).toEqual(['1', '2']);
    });

    it('should be case insensitive', async () => {
      const sites = [createSite({ id: '1', nom: 'MAIRIE DE PARIS' })];
      const store = setup(sites);

      store.setSearchQuery('mairie');

      expect(store.filteredSites()).toHaveLength(1);
    });

    it('should match partial strings', async () => {
      const sites = [createSite({ id: '1', nom: 'Ecole Primaire Jean Moulin' })];
      const store = setup(sites);

      store.setSearchQuery('moulin');

      expect(store.filteredSites()).toHaveLength(1);
    });

    it('should ignore accents in search query', () => {
      const sites = [createSite({ id: '1', nom: 'Collège Victor Hugo' })];
      const store = setup(sites);

      store.setSearchQuery('college');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].nom).toBe('Collège Victor Hugo');
    });

    it('should ignore accents in site data', () => {
      const sites = [createSite({ id: '1', nom: 'College Victor Hugo' })];
      const store = setup(sites);

      store.setSearchQuery('collège');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].nom).toBe('College Victor Hugo');
    });

    it('should match accented query with accented data', () => {
      const sites = [
        createSite({ id: '1', nom: 'École Élémentaire' }),
        createSite({ id: '2', nom: 'Gymnase' }),
      ];
      const store = setup(sites);

      store.setSearchQuery('école');

      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].nom).toBe('École Élémentaire');
    });
  });

  describe('computed: resultsCount', () => {
    it('should return the count of filtered sites', async () => {
      const sites = [
        createSite({ id: '1', nom: 'Mairie' }),
        createSite({ id: '2', nom: 'Ecole' }),
        createSite({ id: '3', nom: 'Gymnase' }),
      ];
      const store = setup(sites);

      expect(store.resultsCount()).toBe(3);

      store.setSearchQuery('mairie');

      expect(store.resultsCount()).toBe(1);
    });
  });

  describe('method: setSearchQuery', () => {
    it('should update searchQuery', async () => {
      const store = setup();

      store.setSearchQuery('test query');

      expect(store.searchQuery()).toBe('test query');
    });
  });

  describe('method: toggleScrollToSelected', () => {
    it('should toggle scrollToSelected value', () => {
      const store = setup();

      expect(
        store.scrollToSelected(),
        'scrollToSelected doit être true lors de l initialisation',
      ).toBe(true);

      store.toggleScrollToSelected();
      expect(
        store.scrollToSelected(),
        'scrollToSelected doit être false lors après un premier toggle',
      ).toBe(false);

      store.toggleScrollToSelected();
      expect(
        store.scrollToSelected(),
        'scrollToSelected doit être true après un second toggle',
      ).toBe(true);
    });
  });

  describe('reactivity', () => {
    it('should update filteredSites when sites change', () => {
      const store = setup([createSite({ id: '1', nom: 'Site Initial' })]);

      expect(store.allSites()).toHaveLength(1);

      mockEntities.set([
        createSite({ id: '1', nom: 'Site Initial' }),
        createSite({ id: '2', nom: 'Nouveau Site' }),
      ]);

      expect(store.allSites()).toHaveLength(2);
    });

    it('should re-filter when searchQuery changes', async () => {
      const sites = [
        createSite({ id: '1', nom: 'Mairie' }),
        createSite({ id: '2', nom: 'Ecole' }),
      ];
      const store = setup(sites);

      expect(store.filteredSites()).toHaveLength(2);

      store.setSearchQuery('mairie');
      expect(store.filteredSites()).toHaveLength(1);

      store.setSearchQuery('ecole');
      expect(store.filteredSites()).toHaveLength(1);
      expect(store.filteredSites()[0].nom).toBe('Ecole');
    });
  });
});
