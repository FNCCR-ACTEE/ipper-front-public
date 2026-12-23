// Fixtures minimales pour les tests du dashboard.
// Deux sites avec un bâtiment chacun, utilisant une parcelle connue.
// Les PDLs sont créés dans le setup après récupération des IDs de sites.

import { ENERGIE_CATEGORY } from '@domains/pdls/models/pdl-type-energie.model';

export const OP_ID = '219400801';

export const siteFixtures = [
  {
    opId: OP_ID,
    nom: 'e2e-dashboard-site-1',
    estVerifie: false,
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.4383653700351715, 48.84738165417539],
            [2.4383901804685593, 48.84730840358088],
            [2.438652366399765, 48.84718308303812],
            [2.4391914904117584, 48.84722014971021],
            [2.4393215775489807, 48.84788778637943],
            [2.4383653700351715, 48.84738165417539],
          ],
        ],
      ],
    },
    usagePrincipal: 'administratif',
    adressePrincipale: {
      cleInteropBan: '94080_3185_00003',
      codeInsee: '',
      codePostal: '94300',
      nomCommune: 'Vincennes',
      nomVoie: 'Rue Eugène Renaud',
      numero: 3,
      rep: null,
      position: {
        type: 'Point',
        coordinates: [2.43877090033, 48.84748169168],
      },
    },
    batiments: [
      {
        nom: 'Bâtiment 1',
        emprise: {
          type: 'MultiPolygon',
          coordinates: [
            [
              [
                [2.439096473405987, 48.847541227728264],
                [2.439101652842117, 48.84756643383596],
                [2.439097373587084, 48.84745759231004],
                [2.439096473405987, 48.847541227728264],
              ],
            ],
          ],
        },
        usagePrincipal: null,
        rnbs: ['1MTHC8B11FFJ'],
        anneeConstruction: null,
        proprietaire: null,
        occupantPrincipal: null,
        sirenOccupant: null,
        estOccupationTotale: true,
        surfacePlancher: 100,
        estChauffeRefroidi: true,
        adressePrincipale: null,
        zones: [],
      },
    ],
    parcelles: ['940800000E0135'],
  },
  {
    opId: OP_ID,
    nom: 'e2e-dashboard-site-2',
    estVerifie: false,
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.4383653700351715, 48.84738165417539],
            [2.4383901804685593, 48.84730840358088],
            [2.438652366399765, 48.84718308303812],
            [2.4391914904117584, 48.84722014971021],
            [2.4393215775489807, 48.84788778637943],
            [2.4383653700351715, 48.84738165417539],
          ],
        ],
      ],
    },
    usagePrincipal: 'administratif',
    adressePrincipale: {
      cleInteropBan: '94080_3185_00005',
      codeInsee: '',
      codePostal: '94300',
      nomCommune: 'Vincennes',
      nomVoie: 'Rue Eugène Renaud',
      numero: 5,
      rep: null,
      position: {
        type: 'Point',
        coordinates: [2.43921443326, 48.84778421587],
      },
    },
    batiments: [
      {
        nom: 'Bâtiment 1',
        emprise: {
          type: 'MultiPolygon',
          coordinates: [
            [
              [
                [2.438624560000655, 48.84770719297401],
                [2.438619477657688, 48.84767299379496],
                [2.438796540454677, 48.847681019285936],
                [2.438624560000655, 48.84770719297401],
              ],
            ],
          ],
        },
        usagePrincipal: null,
        rnbs: ['DFTXKJ183BF6'],
        anneeConstruction: null,
        proprietaire: null,
        occupantPrincipal: null,
        sirenOccupant: null,
        estOccupationTotale: true,
        surfacePlancher: 50,
        estChauffeRefroidi: false,
        adressePrincipale: null,
        zones: [],
      },
    ],
    parcelles: ['940800000E0135'],
  },
];

export function buildPdlFixture(
  siteId: string,
  batimentId: string,
  index: number,
): object {
  return {
    id: '',
    opId: OP_ID,
    typeEnergie: ENERGIE_CATEGORY.ELECTRICITE,
    customIdentifier: null,
    lastDataUpdate: null,
    position: null,
    description: '',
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
      items: [
        {
          siteId: siteId,
          percentage: null,
          batiments: [
            {
              batimentId: batimentId,
              batimentName: 'Bâtiment 1',
              percentage: 100,
            },
          ],
        },
      ],
    },
    unit: 'kwh',
    pdlIdentifier: `1234567891${index}`,
    marqueModele: null,
    dateMiseEnService: null,
    volumeDeStockage: null,
    estCommunicant: false,
    distributeur: null,
    mandatStatus: 'not_applicable',
  };
}
