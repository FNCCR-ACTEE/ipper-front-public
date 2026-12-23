import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { OpStore } from '@domains/op/op.store';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { HistoryType } from '@domains/pdls/models/history-type.model';
import {
  MANDATE_TYPE,
  PdlPayload,
  PointDeLivraison,
} from '@domains/pdls/models/pdls.model';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ConsommationEauKpiResponse } from '@domains/consommations-eau/consommations-eau.models';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { Site } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import { Usage } from '@shared/tools/usages.utils';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';

import { PdlDetailsStore } from './identite-pdl.store';

const createConsommationStoreMock = (overrides: Record<string, unknown> = {}) => ({
  consommationsKpiValue: (): unknown => undefined,
  consommationsKpiIsLoading: (): boolean => false,
  consommationsKpiError: (): Error | undefined => undefined,
  ...overrides,
});

const createLivraisonStoreMock = (overrides: Record<string, unknown> = {}) => ({
  livraisonsKpiValue: (): unknown => undefined,
  livraisonsKpiIsLoading: (): boolean => false,
  livraisonsKpiError: (): Error | undefined => undefined,
  ...overrides,
});

describe('PdlDetailsStore', () => {
  const mockTypeEnergie: TypeEnergie = {
    id: 'te-1',
    code: 'electricite',
    label: 'Électricité',
    category: 'electricite',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    typeReseau: 'reseau_de_distribution',
    iconName: 'electricty' as TypeEnergie['iconName'],
    units: [],
    defaultUnit: 'kwh',
  };

  const mockSite: Site = {
    id: 'site-1',
    nom: 'Site Principal',
    opId: 'op-1',
    usagePrincipal: 'BUREAU' as Usage,
    niveauHpe: NiveauHpe.NonAtteint,
    surfaceTotale: 500,
    adressePrincipale: null,
    adresseManuelle: null,
    estNonLocalise: false,
    adresseImport: null,
    parcellesImport: null,
    emprise: { type: 'MultiPolygon', coordinates: [] } as Site['emprise'],
    estIncomplet: false,
    parcelles: [],
    pdls: [],
    surfacesManquantes: 0,
    estVerifie: true,
  };

  const mockPdl: PointDeLivraison = {
    id: 'pdl-1',
    opId: 'op-1',
    typeEnergie: 'electricite',
    customIdentifier: 'CUSTOM-1',
    lastDataUpdate: null,
    position: null,
    description: 'Test PDL',
    estCommunicant: true,
    distributeur: null,
    unit: 'kwh',
    pdlIdentifier: '12345678901',
    marqueModele: 'Marque X',
    dateMiseEnService: '2024-01-15',
    volumeDeStockage: null,
    mandatStatus: MANDATE_TYPE.PENDING,
    typeRattachement: 'sites_batiments',
    armoire: null,
    descriptionEquipements: 'Desc',
    contrat: {
      identifiant: 'CONTRAT-1',
      fournisseur: 'EDF',
      dateDebut: '2024-01-01',
      dateFin: '2025-01-01',
      puissanceSouscrite: 100,
      tarif: 'C5',
      optionTarifaire: null,
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
    distribution: {
      items: [
        {
          siteId: 'site-1',
          siteName: 'Site Principal',
          percentage: 60,
          batiments: [],
        },
      ],
    },
  };

  const isWaterMeter = signal(false);
  const waterKpiValue = signal<ConsommationEauKpiResponse | undefined>(undefined);
  const waterKpiIsLoading = signal(false);
  const waterKpiError = signal<Error | undefined>(undefined);
  const hasPermissions = vi.fn();

  beforeEach(() => {
    isWaterMeter.set(false);
    waterKpiValue.set(undefined);
    waterKpiIsLoading.set(false);
    waterKpiError.set(undefined);
    hasPermissions.mockReset().mockReturnValue(false);
  });

  let mockSelectedPdlId: ReturnType<typeof signal<string | null>>;
  let mockPdlListEntityMap: ReturnType<typeof signal<Record<string, PointDeLivraison>>>;
  let mockTypeEnergieEntities: ReturnType<typeof signal<TypeEnergie[]>>;
  let mockSelectedOpId: ReturnType<typeof signal<string | null>>;
  let mockSiteEntityMap: ReturnType<typeof signal<Record<string, Site>>>;
  let mockSetSelectedPdl: Mock;
  let mockUpdate: Mock;

  const setup = (
    pdls: Record<string, PointDeLivraison> = {},
    selectedPdlId: string | null = null,
    selectedOpId: string | null = 'op-1',
    typeEnergies: TypeEnergie[] = [],
    siteEntityMap: Record<string, Site> = {},
    consommationStoreMock: ReturnType<
      typeof createConsommationStoreMock
    > = createConsommationStoreMock(),
    livraisonStoreMock: ReturnType<
      typeof createLivraisonStoreMock
    > = createLivraisonStoreMock(),
  ) => {
    mockSelectedPdlId = signal(selectedPdlId);
    mockPdlListEntityMap = signal(pdls);
    mockTypeEnergieEntities = signal(typeEnergies);
    mockSelectedOpId = signal(selectedOpId);
    mockSiteEntityMap = signal(siteEntityMap);
    mockSetSelectedPdl = vi.fn();
    mockUpdate = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        PdlDetailsStore,
        {
          provide: PdlsStore,
          useValue: {
            selectedPdlId: mockSelectedPdlId,
            pdlListEntityMap: mockPdlListEntityMap,
            typeEnergieEntities: mockTypeEnergieEntities,
            selectedPdlHistoryType: signal<HistoryType | null>(null),
            isLivraisonHistory: signal(false),
            isSelectedPdlWaterMeter: isWaterMeter,
            conversionFactor: () => () => null,
            conversionFactorsError: () => null,
            setSelectedPdl: mockSetSelectedPdl,
            update: mockUpdate,
          },
        },
        {
          provide: OpStore,
          useValue: { selectedOpId: mockSelectedOpId },
        },
        { provide: AuthenticationStore, useValue: { hasPermissions } },
        {
          provide: SiteStore,
          useValue: { entityMap: mockSiteEntityMap },
        },
        {
          provide: PdlConsommationStore,
          useValue: consommationStoreMock,
        },
        {
          provide: PdlLivraisonsStore,
          useValue: livraisonStoreMock,
        },
        {
          provide: ConsommationsEauStore,
          useValue: {
            kpiValue: waterKpiValue,
            kpiIsLoading: waterKpiIsLoading,
            kpiError: waterKpiError,
          },
        },
      ],
    });

    return TestBed.inject(PdlDetailsStore);
  };

  describe('initial state', () => {
    it('should initialize isEditPdlInEditing to false', () => {
      const store = setup();
      expect(store.isEditPdlInEditing()).toBe(false);
    });

    it('should initialize detailOpened to false', () => {
      const store = setup();
      expect(store.detailOpened()).toBe(false);
    });

    it('should initialize hoveredSite to null', () => {
      const store = setup();
      expect(store.hoveredSiteId()).toBeNull();
    });

    it('should initialize selectedSite to null', () => {
      const store = setup();
      expect(store.selectedSiteId()).toBeNull();
    });
  });

  describe('selectedPdl', () => {
    it('should return null when no PDL ID is selected', () => {
      const store = setup({ 'pdl-1': mockPdl }, null);
      expect(store.selectedPdl()).toBeNull();
    });

    it('should return the matching PDL when ID is selected', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1');
      expect(store.selectedPdl()).toEqual(mockPdl);
    });

    it('should return undefined when selected ID is not in the map', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-unknown');
      expect(store.selectedPdl()).toBeUndefined();
    });

    it('should react to a selectedPdlId change', () => {
      const pdl2: PointDeLivraison = {
        ...mockPdl,
        id: 'pdl-2',
        pdlIdentifier: '98765432100',
      };
      const store = setup({ 'pdl-1': mockPdl, 'pdl-2': pdl2 }, 'pdl-1');
      expect(store.selectedPdl()?.pdlIdentifier).toBe('12345678901');

      mockSelectedPdlId.set('pdl-2');
      expect(store.selectedPdl()?.pdlIdentifier).toBe('98765432100');
    });
  });

  describe('kpis', () => {
    it('should not throw and keep isLoading false when the KPI resource is in error', () => {
      const consommationStoreMock = createConsommationStoreMock({
        consommationsKpiError: (): Error => new Error('500'),
        consommationsKpiValue: (): unknown => {
          throw new Error('value() called while resource is in error state');
        },
      });

      const store = setup(
        { 'pdl-1': mockPdl },
        'pdl-1',
        'op-1',
        [mockTypeEnergie],
        {},
        consommationStoreMock,
      );

      expect(() => store.kpis()).not.toThrow();
      expect(store.kpis().isLoading).toBe(false);
      expect(store.kpis().cards).toEqual([]);
    });
  });

  describe('water meter', () => {
    const setupWater = () => {
      isWaterMeter.set(true);
      return setup({ 'pdl-1': mockPdl }, 'pdl-1');
    };

    it('should show the water indicators', () => {
      const store = setupWater();
      waterKpiValue.set({
        anneeDerniereConsommation: {
          annee: 2025,
          quantite: 2590,
          unite: 'm3',
          du: '2025-01-01',
          au: '2025-12-31',
        },
        derniereDonnee: null,
        repartitionParSite: [],
      });

      expect(store.kpis().cards.map((card) => card.title)).toEqual(['Consommation 2025']);
    });

    it('should follow the loading of the water indicators', () => {
      const store = setupWater();
      waterKpiIsLoading.set(true);

      expect(store.kpis().isLoading).toBe(true);
    });

    it('should flag the indicators in error', () => {
      const store = setupWater();
      waterKpiError.set(new Error('500'));

      expect(store.kpis().hasError).toBe(true);
      expect(store.kpis().cards).toEqual([]);
    });

    it('should only offer to add a consumption with the write permission', () => {
      expect(setupWater().canAddConsommation()).toBe(false);
    });

    it('should offer to add a consumption with the write permission', () => {
      hasPermissions.mockReturnValue(true);

      expect(setupWater().canAddConsommation()).toBe(true);
    });
  });

  describe('isCommunicant', () => {
    it('should return undefined when no PDL is selected', () => {
      const store = setup();
      expect(store.isCommunicant()).toBeUndefined();
    });

    it('should return true when selected PDL is communicant', () => {
      const store = setup({ 'pdl-1': { ...mockPdl, estCommunicant: true } }, 'pdl-1');
      expect(store.isCommunicant()).toBe(true);
    });

    it('should return false when selected PDL is not communicant', () => {
      const store = setup({ 'pdl-1': { ...mockPdl, estCommunicant: false } }, 'pdl-1');
      expect(store.isCommunicant()).toBe(false);
    });
  });

  describe('selectedPdlEnergyInfo', () => {
    it('should return null when no PDL is selected', () => {
      const store = setup({}, null, 'op-1', [mockTypeEnergie]);
      expect(store.selectedPdlEnergyInfo()).toBeNull();
    });

    it('should return the matching TypeEnergie for the selected PDL', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1', [mockTypeEnergie]);
      expect(store.selectedPdlEnergyInfo()).toEqual(mockTypeEnergie);
    });

    it('should return undefined when no TypeEnergie matches the PDL energy type', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1', []);
      expect(store.selectedPdlEnergyInfo()).toBeUndefined();
    });

    it('should react to typeEnergieEntities change', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1', []);
      expect(store.selectedPdlEnergyInfo()).toBeUndefined();

      mockTypeEnergieEntities.set([mockTypeEnergie]);
      expect(store.selectedPdlEnergyInfo()).toEqual(mockTypeEnergie);
    });
  });

  describe('selectedPdlName', () => {
    it('should return undefined when no PDL is selected', () => {
      const store = setup();
      expect(store.selectedPdlName()).toBeUndefined();
    });

    it('should return the pdlIdentifier of the selected PDL', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1');
      expect(store.selectedPdlName()).toBe('12345678901');
    });
  });

  describe('selectedPdlSiteNameList', () => {
    it('should return undefined when no PDL is selected', () => {
      const store = setup();
      expect(store.selectedPdlSiteNameList()).toBeUndefined();
    });

    it('should return the list of site names from distribution items', () => {
      const pdlWithMultipleSites: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            { siteId: 'site-1', siteName: 'Site Alpha', percentage: 60, batiments: [] },
            { siteId: 'site-2', siteName: 'Site Beta', percentage: 40, batiments: [] },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlWithMultipleSites }, 'pdl-1');
      expect(store.selectedPdlSiteNameList()).toEqual(['Site Alpha', 'Site Beta']);
    });

    it('should return an empty array when distribution has no items', () => {
      const pdlNoSites: PointDeLivraison = {
        ...mockPdl,
        distribution: { items: [] },
      };
      const store = setup({ 'pdl-1': pdlNoSites }, 'pdl-1');
      expect(store.selectedPdlSiteNameList()).toEqual([]);
    });
  });

  describe('isOrphan', () => {
    it('should be false when no PDL is selected', () => {
      const store = setup();
      expect(store.isOrphan()).toBe(false);
    });

    it('should be false when the PDL is attached to a site', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1');
      expect(store.isOrphan()).toBe(false);
    });

    it('should be true when the PDL has no attached site', () => {
      const pdlNoSites: PointDeLivraison = {
        ...mockPdl,
        distribution: { items: [] },
      };
      const store = setup({ 'pdl-1': pdlNoSites }, 'pdl-1');
      expect(store.isOrphan()).toBe(true);
    });
  });

  describe('public lighting PDL', () => {
    const eclairagePdl: PointDeLivraison = {
      ...mockPdl,
      typeRattachement: 'armoire_eclairage',
      distribution: { items: [] },
      armoire: {
        id: 'armoire-1',
        nom: 'Armoire Quai Mayaud',
        adressePrincipale: {
          cleInteropBan: '49050_0230_00012',
          numero: 12,
          rep: null,
          nomVoie: 'Avenue du Général de Gaulle',
          codePostal: '49650',
          codeInsee: '49050',
          nomCommune: 'Brain-sur-Allonnes',
          position: null,
        },
      },
    };

    it('should not be orphan without distribution', () => {
      const store = setup({ 'pdl-1': eclairagePdl }, 'pdl-1');
      expect(store.isOrphan()).toBe(false);
      expect(store.isEclairagePublic()).toBe(true);
    });

    it('should expose the armoire name and formatted address', () => {
      const store = setup({ 'pdl-1': eclairagePdl }, 'pdl-1');
      expect(store.armoireName()).toBe('Armoire Quai Mayaud');
      expect(store.armoireAdresse()).toBe(
        '12, Avenue du Général de Gaulle 49650 Brain-sur-Allonnes',
      );
    });

    it('should expose null name and address without armoire', () => {
      const store = setup({ 'pdl-1': { ...eclairagePdl, armoire: null } }, 'pdl-1');
      expect(store.armoireName()).toBeNull();
      expect(store.armoireAdresse()).toBeNull();
    });

    it('should not be a public lighting PDL for a sites and buildings PDL', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1');
      expect(store.isEclairagePublic()).toBe(false);
    });
  });

  describe('canEditRattachement', () => {
    it.each([
      [true, true],
      [false, false],
    ])('should be %s when the PDL write permission is %s', (granted, expected) => {
      const hasPermissions = vi.fn().mockReturnValue(granted);
      TestBed.overrideProvider(AuthenticationStore, { useValue: { hasPermissions } });
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-7');

      expect(store.canEditRattachement()).toBe(expected);
      expect(hasPermissions).toHaveBeenCalledWith('energiesPdl', 'write', 'op-7');
    });
  });

  describe('sitesRepartition', () => {
    it('should return undefined when no PDL is selected', () => {
      const store = setup({}, null, 'op-1', [], { 'site-1': mockSite });
      expect(store.sitesRepartition()).toBeUndefined();
    });

    it('should map distribution items to site repartition using SiteStore entityMap', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
      });

      const result = store.sitesRepartition();
      expect(result).toBeDefined();
      expect(result!.length).toBe(1);
      expect(result![0]).toEqual(
        expect.objectContaining({
          siteId: 'site-1',
          siteName: 'Site Principal',
          siteUsage: mockSite.usagePrincipal,
          hpe: mockSite.niveauHpe,
          surfacePlancher: mockSite.surfaceTotale,
          batiments: [],
          totalPercentage: 60,
        }),
      );
    });

    for (const usagePrincipal of [null, '']) {
      it(`should expose a null siteUsage when the site usage is ${JSON.stringify(usagePrincipal)}`, () => {
        const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1', [], {
          'site-1': { ...mockSite, usagePrincipal } as unknown as Site,
        });
        expect(store.sitesRepartition()![0].siteUsage).toBeNull();
      });
    }

    it('should use distribution.percentage as totalPercentage when defined at site level', () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
      });
      const result = store.sitesRepartition();
      expect(result![0].totalPercentage).toBe(60);
      expect(result![0].isPerSite).toBe(true);
    });

    it('should use the site percentage even when batiments are populated at 0% (per-site repartition)', () => {
      const pdlPerSiteWithBatiments: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site Principal',
              percentage: 50,
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: 0 },
                { batimentId: 'bat-2', batimentName: 'Bâtiment B', percentage: 0 },
              ],
            },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlPerSiteWithBatiments }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
      });
      const result = store.sitesRepartition();
      expect(result![0].totalPercentage).toBe(50);
      expect(result![0].isPerSite).toBe(true);
    });

    it('should sum batiments percentages as totalPercentage when site percentage is null (per-batiment)', () => {
      const pdlWithBatiments: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site Principal',
              percentage: null,
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: 30 },
                { batimentId: 'bat-2', batimentName: 'Bâtiment B', percentage: 25 },
              ],
            },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlWithBatiments }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
      });
      const result = store.sitesRepartition();
      expect(result![0].totalPercentage).toBe(55);
      expect(result![0].isPerSite).toBe(false);
    });

    it('should treat null batiment percentage as 0 in sum', () => {
      const pdlWithNullBatiment: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site Principal',
              percentage: null,
              batiments: [
                { batimentId: 'bat-1', batimentName: 'Bâtiment A', percentage: null },
                { batimentId: 'bat-2', batimentName: 'Bâtiment B', percentage: 40 },
              ],
            },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlWithNullBatiment }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
      });
      const result = store.sitesRepartition();
      expect(result![0].totalPercentage).toBe(40);
    });
  });

  describe('totalPercentage', () => {
    it('should return undefined when no PDL is selected', () => {
      const store = setup();
      expect(store.totalPercentage()).toBeUndefined();
    });

    it('should sum all site totalPercentages', () => {
      const site2: Site = { ...mockSite, id: 'site-2', nom: 'Site Secondaire' };
      const pdlTwoSites: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site Principal',
              percentage: 60,
              batiments: [],
            },
            {
              siteId: 'site-2',
              siteName: 'Site Secondaire',
              percentage: 30,
              batiments: [],
            },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlTwoSites }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
        'site-2': site2,
      });
      expect(store.totalPercentage()).toBe(90);
    });

    it('should cap total at 100 when decimal parts slightly exceed 100', () => {
      const site2: Site = { ...mockSite, id: 'site-2', nom: 'Site Secondaire' };
      const pdlOverflow: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site Principal',
              percentage: 42.86,
              batiments: [],
            },
            {
              siteId: 'site-2',
              siteName: 'Site Secondaire',
              percentage: null,
              batiments: [
                { batimentId: 'bat-1', batimentName: 'A', percentage: 14.29 },
                { batimentId: 'bat-2', batimentName: 'B', percentage: 14.29 },
                { batimentId: 'bat-3', batimentName: 'C', percentage: 14.29 },
                { batimentId: 'bat-4', batimentName: 'D', percentage: 14.29 },
              ],
            },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlOverflow }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
        'site-2': site2,
      });
      expect(store.totalPercentage()).toBe(100);
      expect(store.remainingPercentage()).toBe(0);
    });
  });

  describe('remainingPercentage', () => {
    it('should return undefined when no PDL is selected', () => {
      const store = setup();
      expect(store.remainingPercentage()).toBeUndefined();
    });

    it('should return 100 minus the sum of all site totalPercentages', () => {
      const site2: Site = { ...mockSite, id: 'site-2', nom: 'Site Secondaire' };
      const pdlTwoSites: PointDeLivraison = {
        ...mockPdl,
        distribution: {
          items: [
            {
              siteId: 'site-1',
              siteName: 'Site Principal',
              percentage: 60,
              batiments: [],
            },
            {
              siteId: 'site-2',
              siteName: 'Site Secondaire',
              percentage: 30,
              batiments: [],
            },
          ],
        },
      };
      const store = setup({ 'pdl-1': pdlTwoSites }, 'pdl-1', 'op-1', [], {
        'site-1': mockSite,
        'site-2': site2,
      });
      expect(store.remainingPercentage()).toBe(10);
    });

    it('should return 100 when distribution has no items', () => {
      const pdlNoSites: PointDeLivraison = { ...mockPdl, distribution: { items: [] } };
      const store = setup({ 'pdl-1': pdlNoSites }, 'pdl-1', 'op-1', [], {});
      expect(store.remainingPercentage()).toBe(100);
    });
  });

  describe('hoverSite', () => {
    it('should set hoveredSite to the given siteId', () => {
      const store = setup();
      store.hoverSite('site-1');
      expect(store.hoveredSiteId()).toBe('site-1');
    });

    it('should set hoveredSite to null', () => {
      const store = setup();
      store.hoverSite('site-1');
      store.hoverSite(null);
      expect(store.hoveredSiteId()).toBeNull();
    });
  });

  describe('toggleRepartition', () => {
    it('should set selectedSite to siteId when no site is selected', () => {
      const store = setup();
      store.toggleRepartition('site-1');
      expect(store.selectedSiteId()).toBe('site-1');
    });

    it('should deselect the site when the same siteId is toggled again', () => {
      const store = setup();
      store.toggleRepartition('site-1');
      store.toggleRepartition('site-1');
      expect(store.selectedSiteId()).toBeNull();
    });

    it('should switch to a different siteId', () => {
      const store = setup();
      store.toggleRepartition('site-1');
      store.toggleRepartition('site-2');
      expect(store.selectedSiteId()).toBe('site-2');
    });

    it('should set selectedSite to null when called with null', () => {
      const store = setup();
      store.toggleRepartition('site-1');
      store.toggleRepartition(null);
      expect(store.selectedSiteId()).toBeNull();
    });
  });

  describe('enterEditMode', () => {
    it('should set isEditPdlInEditing to true', () => {
      const store = setup();
      store.enterEditMode();
      expect(store.isEditPdlInEditing()).toBe(true);
    });

    it('should not affect detailOpened', () => {
      const store = setup();
      store.enterEditMode();
      expect(store.detailOpened()).toBe(false);
    });
  });

  describe('leaveEditMode', () => {
    it('should set isEditPdlInEditing to false', () => {
      const store = setup();
      store.enterEditMode();
      store.leaveEditMode();
      expect(store.isEditPdlInEditing()).toBe(false);
    });

    it('should be idempotent when already false', () => {
      const store = setup();
      store.leaveEditMode();
      expect(store.isEditPdlInEditing()).toBe(false);
    });
  });

  describe('openDetails', () => {
    it('should set detailOpened to true', () => {
      const store = setup();
      store.openDetails();
      expect(store.detailOpened()).toBe(true);
    });

    it('should not affect isEditPdlInEditing', () => {
      const store = setup();
      store.openDetails();
      expect(store.isEditPdlInEditing()).toBe(false);
    });
  });

  describe('closeDetails', () => {
    it('should set detailOpened to false', () => {
      const store = setup();
      store.openDetails();
      store.closeDetails();
      expect(store.detailOpened()).toBe(false);
    });

    it('should be idempotent when already false', () => {
      const store = setup();
      store.closeDetails();
      expect(store.detailOpened()).toBe(false);
    });
  });

  describe('setSelectedPdl', () => {
    it('should delegate to PdlsStore.setSelectedPdl with the given ID', () => {
      const store = setup();
      store.setSelectedPdl('pdl-1');
      expect(mockSetSelectedPdl).toHaveBeenCalledWith('pdl-1');
    });

    it('should delegate to PdlsStore.setSelectedPdl with null', () => {
      const store = setup();
      store.setSelectedPdl(null);
      expect(mockSetSelectedPdl).toHaveBeenCalledWith(null);
    });
  });

  describe('updatePdl', () => {
    const mockPdlPayload: PdlPayload = { ...mockPdl, armoire: null };

    it('should call PdlsStore.update with the payload enriched with selectedPdlId and selectedOpId', async () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-42');
      mockUpdate.mockReturnValue(Promise.resolve({ status: 'success', value: mockPdl }));

      const partialPayload: PdlPayload = {
        ...mockPdlPayload,
        id: 'ignored',
        opId: 'ignored',
      };
      await store.updatePdl(partialPayload);

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'pdl-1', opId: 'op-42' }),
      );
    });

    it('should use empty string for id when selectedPdlId is null', async () => {
      const store = setup({}, null, 'op-1');
      mockUpdate.mockReturnValue(Promise.resolve({ status: 'success', value: mockPdl }));

      await store.updatePdl(mockPdlPayload);

      expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ id: '' }));
    });

    it('should use empty string for opId when selectedOpId is null', async () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', null);
      mockUpdate.mockReturnValue(Promise.resolve({ status: 'success', value: mockPdl }));

      await store.updatePdl(mockPdlPayload);

      expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ opId: '' }));
    });

    it('should preserve all other payload fields', async () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1');
      mockUpdate.mockReturnValue(Promise.resolve({ status: 'success', value: mockPdl }));

      await store.updatePdl(mockPdlPayload);

      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          typeEnergie: 'electricite',
          pdlIdentifier: '12345678901',
        }),
      );
    });

    it('should return the mutation result from PdlsStore.update', async () => {
      const store = setup({ 'pdl-1': mockPdl }, 'pdl-1', 'op-1');
      const expectedResult = { status: 'success' as const, value: mockPdl };
      mockUpdate.mockReturnValue(Promise.resolve(expectedResult));

      const result = await store.updatePdl(mockPdlPayload);

      expect(result).toEqual(expectedResult);
    });
  });
});
