import { test as base } from 'playwright-bdd';
import { expect } from '@playwright/test';
import { readLocalStorageConfig } from './auth.setup';
import {
  MOCK_LOCALISATION_SITES,
  MOCK_LOCALISATION_SITE_IDS,
} from './site-localisation-data';
import type { SiteResponse } from '@domains/sites/sites.models';

/**
 * État partagé entre les steps d'un même scénario.
 * Remplace les alias Cypress (cy.wrap().as() / cy.get('@alias')).
 */
export type SharedState = {
  siteName?: string;
  pdlIdentifiant?: string;
  existingPdlIdentifiant?: string;
  existingPdlEnergyType?: string;
  pdlTimestamp?: string;
  pdlTimestampModified?: string;
  batimentSurfacePlancher?: string;
  batimentNom?: string;
  batimentProprietaire?: string;
  batimentOccupantPrincipal?: string;
  batimentUsagePrincipal?: string;
  eclairageYear?: string;
  eclairagePointsBefore?: number;
  eclairageConsoBefore?: number;
  eclairagePointsAfter?: number;
  eclairageConsoAfter?: number;
  vehiculesYear?: string;
  vehiculesEssenceVehBefore?: number;
  vehiculesEssenceConsoBefore?: number;
  vehiculesEssenceVehAfter?: number;
  vehiculesEssenceConsoAfter?: number;
  initialBuildingCount?: number;
  newBuildingIndex?: number;
  lastMovedRnbId?: string;
  siteNomInitial?: string;
  batimentHpeInitialState?: string;
};

type CustomFixtures = {
  authenticatedPage: void;
  mockedLocalisationSites: void;
  sharedState: SharedState;
};

/**
 * RNBs sans adresses BAN. La géométrie est valide mais le tableau addresses est vide.
 */
export const siteRnbMockSansAdresse = [
  {
    rnbId: 'XX1NOADDR0001',
    status: 'constructed',
    position: { type: 'Point', coordinates: [2.436299503100642, 48.85265953541381] },
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.436, 48.852],
            [2.4362, 48.852],
            [2.4362, 48.8522],
            [2.436, 48.8522],
            [2.436, 48.852],
          ],
        ],
      ],
    },
    adresses: [],
    ext_ids: [],
    is_active: true,
  },
];

export const siteParcelleMock = {
  id: '940800000C0051',
  referenceCadastrale: '940800000C0051',
  geom: {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [2.435779720544815, 48.85272027495745],
          [2.4359386414289474, 48.85269027190196],
          [2.4360647052526474, 48.852665122268036],
          [2.4360405653715134, 48.852612616851275],
          [2.4361029267311096, 48.852601145072185],
          [2.436084821820259, 48.85255790526594],
          [2.436198815703392, 48.852536726571685],
          [2.43621826171875, 48.85253363801135],
          [2.436245083808899, 48.85252900517054],
          [2.436245083808899, 48.85252901567581],
          [2.4362464249134064, 48.85252878455904],
          [2.4364154040813446, 48.852497457719096],
          [2.436481788754463, 48.8524846622436],
          [2.4364838004112244, 48.8524846622436],
          [2.436661496758461, 48.85245157048149],
          [2.4370115250349045, 48.85238715178855],
          [2.4371469765901566, 48.85236156077792],
          [2.437193915247917, 48.852591438180156],
          [2.437134236097336, 48.852604674850625],
          [2.4365991353988647, 48.85272689327613],
          [2.4365998059511185, 48.852731746709225],
          [2.4365609139204025, 48.852740571131875],
          [2.4365293979644775, 48.852747189447854],
          [2.436515986919403, 48.85271851007235],
          [2.436501905322075, 48.85269027190196],
          [2.43621826171875, 48.8527544695944],
          [2.436191439628601, 48.852760646687614],
          [2.436191439628601, 48.852760268421584],
          [2.4359292536973953, 48.85281910842494],
          [2.43584007024765, 48.8528398457795],
          [2.4358387291431427, 48.8528398457795],
          [2.435789778828621, 48.852739688689695],
          [2.435779720544815, 48.85272027495745],
        ],
      ],
    ],
  },
  adresseBan: [],
};

/**
 * Second RNB mock utilisé dans le test "ajout d'une parcelle met à jour la liste d'adresses".
 * Adresse volontairement différente de siteRnbMock (rue Rabelais au lieu de rue Mirabeau)
 * pour vérifier que les adresses des deux parcelles apparaissent dans le dropdown.
 */
export const siteRnbMock2 = [
  {
    rnbId: 'AA1TEST000001',
    status: 'constructed',
    position: { type: 'Point', coordinates: [2.435, 48.852] },
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.435, 48.852],
            [2.4352, 48.852],
            [2.4352, 48.8522],
            [2.435, 48.8522],
            [2.435, 48.852],
          ],
        ],
      ],
    },
    adresses: [
      {
        cleInteropBan: '94080_6030_00010',
        source: 'bdnb',
        numero: '10',
        rep: '',
        nomVoie: 'rue rabelais',
        nomCommune: 'Vincennes',
        codePostal: '94300',
        codeInsee: '94080',
      },
    ],
    ext_ids: [],
    is_active: true,
  },
];

export const siteParcelleMock2 = {
  id: '940800000C0052',
  referenceCadastrale: '940800000C0052',
  geom: {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [2.4370115250349045, 48.85238715178855],
          [2.4371469765901566, 48.85236156077792],
          [2.437193915247917, 48.852591438180156],
          [2.437134236097336, 48.852604674850625],
          [2.4365991353988647, 48.85272689327613],
          [2.4365998059511185, 48.852731746709225],
          [2.4365609139204025, 48.852740571131875],
          [2.4365293979644775, 48.852747189447854],
          [2.436515986919403, 48.85271851007235],
          [2.436501905322075, 48.85269027190196],
          [2.4370115250349045, 48.85238715178855],
        ],
      ],
    ],
  },
  adresseBan: [],
};

export const siteRnbMock = [
  {
    rnbId: 'BM1TZPB6YQFZ',
    status: 'constructed',
    position: { type: 'Point', coordinates: [2.436299503100642, 48.85265953541381] },
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.43630911190204, 48.85251681713261],
            [2.436339150634105, 48.85251156256037],
            [2.436415629634285, 48.852496633912835],
            [2.436437472432408, 48.85249313940566],
            [2.436483902956779, 48.85248436461264],
            [2.436499818242919, 48.85252491018654],
            [2.436502534006008, 48.8525258223234],
            [2.436541139490839, 48.85261054275139],
            [2.436538404273716, 48.85261142921795],
            [2.436557006239265, 48.852655584819104],
            [2.436516036290434, 48.85266348600852],
            [2.43649555617397, 48.852666986947355],
            [2.436387685103231, 48.852686264514965],
            [2.436229265760384, 48.85271699533788],
            [2.436241180235696, 48.85274942796515],
            [2.436179710529248, 48.85276262853241],
            [2.436066320012123, 48.85278817523022],
            [2.435946105891251, 48.85281458900069],
            [2.435929704197131, 48.85281900841544],
            [2.435840901396551, 48.85283927472698],
            [2.435839528907754, 48.852840167602665],
            [2.435814191624886, 48.85278878536126],
            [2.435808876940625, 48.852776169444205],
            [2.435790187929314, 48.85274010744119],
            [2.43577950015939, 48.85272027141],
            [2.43593928252576, 48.852689547606815],
            [2.436064927886889, 48.85266495813368],
            [2.436040972679418, 48.85261178375253],
            [2.436103775793119, 48.85260128758068],
            [2.436085164498725, 48.85255803120816],
            [2.436135693105673, 48.852548376517],
            [2.436179398241224, 48.85253958899865],
            [2.436198505854198, 48.85253698099358],
            [2.436246299202009, 48.85252821271431],
            [2.43630911190204, 48.85251681713261],
          ],
        ],
      ],
    },
    adresses: [
      {
        cleInteropBan: '94080_6160_00035',
        source: 'bdnb',
        numero: '35',
        rep: '',
        nomVoie: 'rue mirabeau',
        nomCommune: 'Vincennes',
        codePostal: '94300',
        codeInsee: '94080',
      },
    ],
    ext_ids: [
      {
        id: 'bdnb-bc-LNW2-QLU5-2LH1',
        source: 'bdnb',
        created_at: '2023-12-11T14:21:33.199567+00:00',
        source_version: '2023_01',
      },
      {
        id: 'BATIMENT0000000241619083',
        source: 'bdtopo',
        created_at: '2023-12-22T01:43:07.887691+00:00',
        source_version: 'bdtopo_2023_09',
      },
    ],
    is_active: true,
  },
  {
    rnbId: 'EKC1W4JJJBV8',
    status: 'constructed',
    position: { type: 'Point', coordinates: [2.436975568826616, 48.85247726906047] },
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.437011000295778, 48.852387018338995],
            [2.43705196995219, 48.852379116978135],
            [2.437113419556259, 48.852367714561176],
            [2.437127486842126, 48.85245321871638],
            [2.437072850853183, 48.85246465319622],
            [2.437083480772767, 48.85248988492473],
            [2.437096768186722, 48.85252142458323],
            [2.437114007848061, 48.852565573690356],
            [2.436926903610102, 48.852602465919034],
            [2.436880373722778, 48.85249432529934],
            [2.436847131264995, 48.85241772434019],
            [2.436894934112562, 48.85240805649949],
            [2.437011000295778, 48.852387018338995],
          ],
        ],
      ],
    },
    adresses: [
      {
        cleInteropBan: '94080_6160_00035',
        source: 'bdnb',
        numero: '35',
        rep: '',
        nomVoie: 'rue mirabeau',
        nomCommune: 'Vincennes',
        codePostal: '94300',
        codeInsee: '94080',
      },
    ],
    ext_ids: [
      {
        id: 'bdnb-bc-YHGP-SEUC-RG5G',
        source: 'bdnb',
        created_at: '2023-12-11T14:21:38.679909+00:00',
        source_version: '2023_01',
      },
      {
        id: 'BATIMENT0000000241618967',
        source: 'bdtopo',
        created_at: '2023-12-21T18:30:02.660089+00:00',
        source_version: 'bdtopo_2023_09',
      },
    ],
    is_active: true,
  },
  {
    rnbId: '6Z1RNJVX4CE7',
    status: 'constructed',
    position: { type: 'Point', coordinates: [2.437118731232883, 48.85250565475398] },
    emprise: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.43712024297088, 48.85236684731355],
            [2.437142195300644, 48.85247936897318],
            [2.437165442475605, 48.85259819213672],
            [2.437128560903002, 48.85260611276686],
            [2.437061621173051, 48.852621086748755],
            [2.436985113024987, 48.85263871371128],
            [2.43695642731475, 48.85264487415891],
            [2.436945496184203, 48.85264752076137],
            [2.436928237203038, 48.85260517023576],
            [2.436926874456805, 48.85260516382286],
            [2.436926903610102, 48.852602465919034],
            [2.437114007848061, 48.852565573690356],
            [2.437096768186722, 48.85252142458323],
            [2.437083480772767, 48.85248988492473],
            [2.437072850853183, 48.85246465319622],
            [2.437127486842126, 48.85245321871638],
            [2.437113419556259, 48.852367714561176],
            [2.43712024297088, 48.85236684731355],
          ],
        ],
      ],
    },
    adresses: [
      {
        cleInteropBan: '94080_6160_00035',
        source: 'bdnb',
        numero: '35',
        rep: '',
        nomVoie: 'rue mirabeau',
        nomCommune: 'Vincennes',
        codePostal: '94300',
        codeInsee: '94080',
      },
    ],
    ext_ids: [
      {
        id: 'bdnb-bc-WS89-MBYY-UEM8',
        source: 'bdnb',
        created_at: '2023-12-11T14:21:37.870995+00:00',
        source_version: '2023_01',
      },
    ],
    is_active: true,
  },
];

function suggestionAdresse(cleInteropBan: string, numero: number, nomVoie: string) {
  return {
    type: 'rattachee_rnb',
    distanceM: 12,
    adresse: {
      cleInteropBan,
      numero,
      rep: '',
      nomVoie,
      nomCommune: 'Vincennes',
      codePostal: '94300',
      codeInsee: '94080',
    },
  };
}

function withWelcomeTutorialSeen<T extends { preferences?: Record<string, boolean> }>(
  user: T,
): T {
  return { ...user, preferences: { ...user.preferences, tutoBienvenueVu: true } };
}

export const test = base.extend<CustomFixtures>({
  /**
   * Auto-fixture : injecte le localStorage (tokens auth) avant chaque navigation.
   * Remplace le beforeEach de cypress/support/e2e.ts.
   */
  authenticatedPage: [
    async ({ page }, use) => {
      const config = readLocalStorageConfig();
      if (config && Object.keys(config).length > 0) {
        await page.addInitScript((storageData) => {
          for (const [key, value] of Object.entries(storageData)) {
            window.localStorage.setItem(key, value);
          }
        }, config);
      }

      // Masque tous les tutoriels pour qu'ils n'apparaissent jamais dans les tests E2E
      await page.addInitScript(() => {
        window.localStorage.setItem('tuto-rnb', 'true');
      });
      await page.route('**/api/v1/auth/me', async (route) => {
        const response = await route.fetch();
        if (!response.ok()) {
          await route.fulfill({ response });
          return;
        }
        await route.fulfill({
          response,
          json: withWelcomeTutorialSeen(await response.json()),
        });
      });
      await page.route(
        (url) =>
          /\/api\/v1\/auth\/(login|refresh|magic-link\/consume)$/.test(url.pathname),
        async (route) => {
          const response = await route.fetch();
          if (!response.ok()) {
            await route.fulfill({ response });
            return;
          }
          const body = await response.json();
          await route.fulfill({
            response,
            json: { ...body, user: withWelcomeTutorialSeen(body.user) },
          });
        },
      );

      // Neutralise tarteaucitron pour les tests non-cookies : la bannière
      // n'apparaît jamais. Les steps cookies appellent page.unroute() avant
      // de naviguer pour recharger le vrai script.
      await page.route('**/tarteaucitron.io/**', (route) =>
        route.fulfill({ body: '', contentType: 'application/javascript' }),
      );

      // Suggestions de la création de site : les parcelles sont injectées côté client.
      await page.route('**/api/v1/referentiel/adresses/suggestions*', async (route) => {
        const references = new URL(route.request().url()).searchParams.getAll(
          'reference',
        );
        const known = references.some(
          (reference) => reference === '940800000C0051' || reference === '940800000C0052',
        );
        if (!known) {
          await route.continue();
          return;
        }

        const items = [
          references.includes('940800000C0051')
            ? suggestionAdresse('94080_6160_00035', 35, 'rue mirabeau')
            : null,
          references.includes('940800000C0052')
            ? suggestionAdresse('94080_6030_00010', 10, 'rue rabelais')
            : null,
        ].filter((item) => item !== null);

        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            items,
            total: items.length,
            proximiteParcelleTotal: 0,
            rattacheeRnbTotal: items.length,
          }),
        });
      });

      // Mock l'API RNB pour éviter les erreurs CORS en e2e
      await page.route('**/api/v1/referentiel/rnbs*', (route) => {
        const url = new URL(route.request().url());
        const rnbIds = url.searchParams.getAll('rnbId');
        const items = rnbIds.map((rnbId) => ({
          rnbId,
          adresses: [
            {
              cleInteropBan: '94080_8115_00082',
              codeInsee: '',
              codePostal: '94300',
              nomCommune: 'Vincennes',
              nomVoie: 'Rue Raymond du Temple',
              numero: 82,
              rep: null,
            },
          ],
          emprise: {
            type: 'MultiPolygon',
            coordinates: [
              [
                [
                  [2.436, 48.852],
                  [2.4362, 48.852],
                  [2.4362, 48.8522],
                  [2.436, 48.8522],
                  [2.436, 48.852],
                ],
              ],
            ],
          },
          position: { type: 'Point', coordinates: [2.436, 48.852] },
        }));
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ items }),
        });
      });

      await use();
    },
    { auto: true },
  ],

  /**
   * Auto-fixture : injecte 3 sites de test pour la fonctionnalité « site non-localisé »
   * dans toute réponse GET /api/v1/sites. Mode additif (les sites réels restent visibles).
   *
   * Activée uniquement sur les scénarios tagués `@localisation-mock` pour éviter le
   * proxy round-trip backend inutile sur les autres tests (source de flakiness CI).
   *
   * À supprimer (avec son import et le fichier site-localisation-data.ts) quand
   * l'équipe back aura inséré ces sites dans la base de tests e2e.
   */
  mockedLocalisationSites: [
    async ({ page, $tags }, use) => {
      if (!$tags.includes('@localisation-mock')) {
        await use();
        return;
      }

      await page.route(
        (url) => url.pathname === '/api/v1/sites',
        async (route) => {
          if (route.request().method() !== 'GET') {
            await route.continue();
            return;
          }
          const response = await route.fetch();
          const original = (await response.json()) as SiteResponse;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              total: original.total + MOCK_LOCALISATION_SITES.length,
              items: [...original.items, ...MOCK_LOCALISATION_SITES],
            }),
          });
        },
      );

      // GET /batiments?siteId=<mocked> → vide (les sites mockés n'ont pas de bâtiment).
      await page.route(
        (url) => url.pathname === '/api/v1/batiments',
        async (route) => {
          const siteId = new URL(route.request().url()).searchParams.get('siteId');
          if (siteId && MOCK_LOCALISATION_SITE_IDS.has(siteId)) {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ total: 0, items: [] }),
            });
            return;
          }
          await route.continue();
        },
      );

      // GET /pdls?siteId=<mocked> → vide.
      await page.route(
        (url) => url.pathname === '/api/v1/pdls',
        async (route) => {
          const siteId = new URL(route.request().url()).searchParams.get('siteId');
          if (siteId && MOCK_LOCALISATION_SITE_IDS.has(siteId)) {
            await route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ total: 0, items: [] }),
            });
            return;
          }
          await route.continue();
        },
      );

      await use();

      // Évite "route.fetch: Target page... closed" quand un callback de route
      // est encore en vol au moment où le contexte du test se ferme.
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    },
    { auto: true },
  ],

  /**
   * Fixture d'état partagé entre les steps d'un scénario.
   * Chaque scénario reçoit un objet vierge.
   */
  sharedState: async ({}, use) => {
    await use({});
  },
});

export { expect };
