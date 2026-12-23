import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { MANDATE_TYPE, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import {
  groupPdlsByEnergie,
  getSitePdlAllocation,
  getSitePdlAllocationText,
  partitionWaterMeters,
} from './identite-site-energies.utils';

const mockPdl = (
  overrides: Partial<PointDeLivraison> & Pick<PointDeLivraison, 'id' | 'typeEnergie'>,
): PointDeLivraison => ({
  opId: 'op-1',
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
    items: [{ siteId: 'site-1', siteName: 'Site 1', percentage: 100, batiments: [] }],
  },
  unit: 'kwh',
  pdlIdentifier: `pdl-${overrides.id}`,
  marqueModele: null,
  dateMiseEnService: null,
  volumeDeStockage: null,
  ...overrides,
});

const typeEnergies: TypeEnergie[] = [
  {
    id: 'electricite',
    category: 'electricite',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'electricite',
    label: 'Électricité',
    typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
    iconName: 'electricty',
    units: [{ value: 'kwh', label: 'kWh' }],
    defaultUnit: 'kwh',
  },
  {
    id: 'gaz_naturel',
    category: 'gaz_reseau',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'gaz_naturel',
    label: 'Gaz',
    typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
    iconName: 'gaz-natural',
    units: [{ value: 'kwh', label: 'kWh' }],
    defaultUnit: 'kwh',
  },
  {
    id: 'fioul_domestique',
    category: 'fioul_charbon',
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'fioul_domestique',
    label: 'Fioul',
    typeReseau: TYPE_DISTRIBUTION.HORS_RESEAU,
    iconName: 'fuel',
    units: [{ value: 'litre', label: 'L' }],
    defaultUnit: 'litre',
  },
  {
    id: 'eau',
    category: 'eau',
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'eau',
    label: 'Eau',
    typeReseau: TYPE_DISTRIBUTION.EAU,
    iconName: 'water',
    units: [{ value: 'm3', label: 'm³' }],
    defaultUnit: 'm3',
  },
];

describe('partitionWaterMeters', () => {
  it('separates the water meters from the energy delivery points', () => {
    const electricite = mockPdl({ id: 'elec', typeEnergie: 'electricite' });
    const eau = mockPdl({ id: 'eau', typeEnergie: 'eau', unit: 'm3' });
    const fioul = mockPdl({ id: 'fioul', typeEnergie: 'fioul_domestique' });

    expect(partitionWaterMeters([electricite, eau, fioul], typeEnergies)).toEqual({
      energyPdls: [electricite, fioul],
      waterMeters: [eau],
    });
  });

  it('keeps a delivery point of an unknown type among the energies', () => {
    const unknown = mockPdl({ id: 'x', typeEnergie: 'inconnu' });

    expect(partitionWaterMeters([unknown], typeEnergies)).toEqual({
      energyPdls: [unknown],
      waterMeters: [],
    });
  });
});

describe('groupPdlsByEnergie', () => {
  it('should return an empty list when there is no PDL', () => {
    expect(groupPdlsByEnergie([], typeEnergies)).toEqual([]);
  });

  it('should group PDLs by energy type and keep the catalog order', () => {
    const pdls = [
      mockPdl({ id: 'fioul-1', typeEnergie: 'fioul_domestique' }),
      mockPdl({ id: 'elec-2', typeEnergie: 'electricite' }),
      mockPdl({ id: 'gaz-1', typeEnergie: 'gaz_naturel' }),
      mockPdl({ id: 'elec-1', typeEnergie: 'electricite' }),
    ];

    const groups = groupPdlsByEnergie(pdls, typeEnergies);

    expect(groups.map((group) => group.label)).toEqual(['Électricité', 'Gaz', 'Fioul']);
    expect(groups[0].pdls.map((pdl) => pdl.id)).toEqual(['elec-2', 'elec-1']);
    expect(groups[1].pdls).toHaveLength(1);
    expect(groups[2].pdls).toHaveLength(1);
  });

  it('should fallback to the energy code when the catalog entry is missing', () => {
    const pdls = [mockPdl({ id: 'unknown-1', typeEnergie: 'unknown_energy' })];

    const groups = groupPdlsByEnergie(pdls, typeEnergies);

    expect(groups).toEqual([
      expect.objectContaining({
        code: 'unknown_energy',
        label: 'unknown_energy',
        iconName: 'electricty',
      }),
    ]);
  });
});

describe('getSitePdlAllocation', () => {
  it('should compute the site share, remaining share and buildings', () => {
    const pdl = mockPdl({
      id: 'pdl-multi',
      typeEnergie: 'electricite',
      distribution: {
        items: [
          {
            siteId: 'site-1',
            siteName: 'Mairie',
            percentage: null,
            batiments: [
              { batimentId: 'bat-1', batimentName: 'Réfectoire', percentage: 20 },
              { batimentId: 'bat-2', batimentName: 'Salle des Fêtes', percentage: 20 },
              { batimentId: 'bat-3', batimentName: 'Cave', percentage: 0 },
            ],
          },
          {
            siteId: 'site-2',
            siteName: 'Autre site',
            percentage: 60,
            batiments: [],
          },
        ],
      },
    });

    expect(getSitePdlAllocation(pdl, 'site-1')).toEqual({
      sitePercentage: 40,
      remainingPercentage: 60,
      otherSitesCount: 1,
      isVentileParBatiment: true,
      batiments: [
        { batimentId: 'bat-1', batimentName: 'Réfectoire', percentage: 20 },
        { batimentId: 'bat-2', batimentName: 'Salle des Fêtes', percentage: 20 },
      ],
    });
  });

  it('should ignore building rows when the PDL is ventilated at site level', () => {
    const pdl = mockPdl({
      id: 'pdl-site',
      typeEnergie: 'electricite',
      distribution: {
        items: [
          {
            siteId: 'site-1',
            siteName: 'Mairie',
            percentage: 40,
            batiments: [
              { batimentId: 'bat-1', batimentName: 'Réfectoire', percentage: 40 },
            ],
          },
          {
            siteId: 'site-2',
            siteName: 'Autre site',
            percentage: 60,
            batiments: [],
          },
        ],
      },
    });

    expect(getSitePdlAllocation(pdl, 'site-1')).toEqual({
      sitePercentage: 40,
      remainingPercentage: 60,
      otherSitesCount: 1,
      isVentileParBatiment: false,
      batiments: [],
    });
  });
});

describe('getSitePdlAllocationCopy', () => {
  it('should describe a multi-site PDL ventilated by building', () => {
    expect(
      getSitePdlAllocationText({
        sitePercentage: 40,
        remainingPercentage: 60,
        otherSitesCount: 1,
        isVentileParBatiment: true,
        batiments: [],
      }),
    ).toEqual({
      title: '40 % attribué à ce site',
      description: 'Ventilé au site, le reste (60 %) est réparti sur 1 autre site.',
    });
  });

  it('should keep the same multi-site wording when ventilated at site level', () => {
    expect(
      getSitePdlAllocationText({
        sitePercentage: 40,
        remainingPercentage: 60,
        otherSitesCount: 2,
        isVentileParBatiment: false,
        batiments: [],
      }),
    ).toEqual({
      title: '40 % attribué à ce site',
      description: 'Ventilé au site, le reste (60 %) est réparti sur 2 autres sites.',
    });
  });

  it('should describe a dedicated PDL ventilated by building', () => {
    expect(
      getSitePdlAllocationText({
        sitePercentage: 100,
        remainingPercentage: 0,
        otherSitesCount: 0,
        isVentileParBatiment: true,
        batiments: [],
      }),
    ).toEqual({
      title: '100 % attribué à ce site, ventilé par bâtiment.',
      description: 'Entièrement dédié à ce site.',
    });
  });

  it('should keep the same dedicated wording when ventilated at site level', () => {
    expect(
      getSitePdlAllocationText({
        sitePercentage: 100,
        remainingPercentage: 0,
        otherSitesCount: 0,
        isVentileParBatiment: false,
        batiments: [],
      }),
    ).toEqual({
      title: '100 % attribué à ce site, ventilé par bâtiment.',
      description: 'Entièrement dédié à ce site.',
    });
  });
});
