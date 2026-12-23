import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Site } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { MANDATE_TYPE, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { DeleteSiteStore } from './delete-site.store';

describe('DeleteSiteStore', () => {
  const SITE_ID = 'site-1';
  const OTHER_SITE_ID = 'site-2';

  const mockPdl = (id: string, siteIds: string[] = [SITE_ID]): PointDeLivraison => ({
    id,
    opId: 'op-1',
    typeEnergie: 'ELEC',
    customIdentifier: null,
    lastDataUpdate: null,
    position: null,
    description: '',
    estCommunicant: false,
    distributeur: null,
    mandatStatus: MANDATE_TYPE.NOT_APPLICABLE,
    typeRattachement: 'sites_batiments',
    armoire: null,
    contrat: {
      identifiant: null,
      fournisseur: null,
      dateDebut: null,
      dateFin: null,
      puissanceSouscrite: null,
      optionTarifaire: null,
      tarif: null,
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
    distribution: {
      items: siteIds.map((siteId, i) => ({
        siteId,
        siteName: `Site ${i + 1}`,
        percentage: siteIds.length === 1 ? 100 : 50,
        batiments: [],
      })),
    },
    unit: 'kwh',
    pdlIdentifier: `pdl-${id}`,
    marqueModele: null,
    dateMiseEnService: null,
    volumeDeStockage: null,
  });

  const mockTypeEnergie: TypeEnergie = {
    id: 'elec-id',
    code: 'ELEC',
    label: 'Électricité',
    category: 'electricite',
    canBeCommunicating: true,
    withPdlNumberVerification: false,
    typeReseau: 'Réseau de distribution',
    iconName: 'lightning-bolt',
    units: [],
    defaultUnit: null,
  } as unknown as TypeEnergie;

  let siteStoreMock: {
    selectedSite: ReturnType<typeof signal<Site | null>>;
    selectedSiteId: ReturnType<typeof signal<string | undefined>>;
    deleteSiteIsPending: ReturnType<typeof signal<boolean>>;
  };

  let pdlStoreMock: {
    pdlListEntities: ReturnType<typeof signal<PointDeLivraison[]>>;
    typeEnergieEntities: ReturnType<typeof signal<TypeEnergie[]>>;
  };

  const setup = (
    options: {
      selectedSiteId?: string;
      pdls?: PointDeLivraison[];
      typeEnergies?: TypeEnergie[];
      selectedSite?: Site | null;
    } = {},
  ) => {
    const {
      selectedSiteId = SITE_ID,
      pdls = [],
      typeEnergies = [mockTypeEnergie],
      selectedSite = null,
    } = options;

    siteStoreMock = {
      selectedSite: signal(selectedSite),
      selectedSiteId: signal(selectedSiteId),
      deleteSiteIsPending: signal(false),
    };

    pdlStoreMock = {
      pdlListEntities: signal(pdls),
      typeEnergieEntities: signal(typeEnergies),
    };

    TestBed.configureTestingModule({
      providers: [
        DeleteSiteStore,
        { provide: SiteStore, useValue: siteStoreMock },
        { provide: PdlsStore, useValue: pdlStoreMock },
      ],
    });

    return TestBed.inject(DeleteSiteStore);
  };

  describe('siteName', () => {
    it('should return undefined when no site is selected', () => {
      const store = setup({ selectedSite: null });
      expect(store.siteName()).toBeUndefined();
    });

    it('should return the site nom when a site is selected', () => {
      const store = setup({ selectedSite: { id: SITE_ID, nom: 'Mon Site' } as Site });
      expect(store.siteName()).toBe('Mon Site');
    });
  });

  describe('sitePdls', () => {
    it('should return empty array when no selectedSiteId', () => {
      const store = setup({ selectedSiteId: undefined });
      expect(store.sitePdls()).toEqual([]);
    });

    it('should return empty array when no PDLs exist', () => {
      const store = setup({ pdls: [] });
      expect(store.sitePdls()).toEqual([]);
    });

    it('should return PDLs that belong to the selected site', () => {
      const pdl = mockPdl('pdl-1', [SITE_ID]);
      const store = setup({ pdls: [pdl] });
      expect(store.sitePdls().length).toBe(1);
      expect(store.sitePdls()[0].id).toBe('pdl-1');
    });

    it('should exclude PDLs that do not belong to the selected site', () => {
      const pdl = mockPdl('pdl-1', [OTHER_SITE_ID]);
      const store = setup({ pdls: [pdl] });
      expect(store.sitePdls()).toEqual([]);
    });

    it('should include PDLs shared between multiple sites when one matches', () => {
      const pdl = mockPdl('pdl-1', [SITE_ID, OTHER_SITE_ID]);
      const store = setup({ pdls: [pdl] });
      expect(store.sitePdls().length).toBe(1);
    });

    it('should add energyInfo to each PDL', () => {
      const pdl = mockPdl('pdl-1', [SITE_ID]);
      const store = setup({ pdls: [pdl], typeEnergies: [mockTypeEnergie] });
      expect(store.sitePdls()[0].energyInfo).toEqual(mockTypeEnergie);
    });
  });

  describe('sitePdlsLength', () => {
    it('should return 0 when no PDLs belong to the site', () => {
      const store = setup({ pdls: [] });
      expect(store.sitePdlsLength()).toBe(0);
    });

    it('should return the number of PDLs belonging to the site', () => {
      const store = setup({ pdls: [mockPdl('pdl-1'), mockPdl('pdl-2')] });
      expect(store.sitePdlsLength()).toBe(2);
    });
  });

  describe('hasPdls', () => {
    it('should be false when the site has no PDL', () => {
      expect(setup({ pdls: [] }).hasPdls()).toBe(false);
    });

    it('should be true when the site has PDLs', () => {
      expect(setup({ pdls: [mockPdl('pdl-1')] }).hasPdls()).toBe(true);
    });

    it('should follow PDLs loaded after the store creation', () => {
      const store = setup({ pdls: [] });
      expect(store.hasPdls()).toBe(false);
      pdlStoreMock.pdlListEntities.set([mockPdl('pdl-1')]);
      expect(store.hasPdls()).toBe(true);
      expect(store.sitePdlsLength()).toBe(1);
    });
  });

  describe('isDeletePending', () => {
    it('should re-expose the site deletion pending state', () => {
      const store = setup();
      expect(store.isDeletePending()).toBe(false);
      siteStoreMock.deleteSiteIsPending.set(true);
      expect(store.isDeletePending()).toBe(true);
    });
  });
});
