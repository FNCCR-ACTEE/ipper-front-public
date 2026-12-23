import { AdressePrincipale } from '@domains/sites/sites.models';
import { Usage } from '@shared/tools/usages.utils';
import { MultiPolygon } from 'geojson';
import { Batiment, BatimentListPerSite } from './batiment.model';
import { BatimentUtils } from './batiment.utils';

describe('BatimentUtils', () => {
  const emprise: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    ],
  };

  const batiment = (overrides: Partial<Batiment>): Batiment => ({
    id: 'bat-1',
    siteId: 'site-1',
    nom: 'Batiment 1',
    anneeConstruction: 2020,
    estChauffeRefroidi: true,
    occupantPrincipal: 'Mairie',
    estOccupationTotale: true,
    sirenProprietaire: 0,
    raisonSocialeProprietaire: null,
    raisonSocialeOccupant: null,
    rnbs: [],
    surfacePlancher: 500,
    surfaceChauffee: 400,
    usagePrincipal: 'mairie' as Usage,
    adressePrincipale: { cleInteropBan: '123' } as AdressePrincipale,
    adresseManuelle: null,
    adresseImport: null,
    ...overrides,
  });

  describe('mergeBatiment', () => {
    it("conserve l'emprise existante quand l'entrant n'a pas la clé", () => {
      const incoming = batiment({ nom: 'Renommé' });

      expect(BatimentUtils.mergeBatiment(batiment({ emprise }), incoming)).toEqual({
        ...incoming,
        emprise,
      });
    });

    it("conserve l'emprise existante quand l'entrant la vaut null", () => {
      const incoming = { ...batiment({}), emprise: null } as unknown as Batiment;

      expect(
        BatimentUtils.mergeBatiment(batiment({ emprise }), incoming).emprise,
      ).toEqual(emprise);
    });

    it("prend l'emprise entrante quand elle est fournie", () => {
      const other: MultiPolygon = {
        ...emprise,
        coordinates: [
          [
            [
              [2, 2],
              [3, 2],
              [3, 3],
              [2, 2],
            ],
          ],
        ],
      };

      expect(
        BatimentUtils.mergeBatiment(batiment({ emprise }), batiment({ emprise: other }))
          .emprise,
      ).toEqual(other);
    });

    it("retourne l'entrant tel quel sans existant", () => {
      const incoming = batiment({});

      expect(BatimentUtils.mergeBatiment(undefined, incoming)).toEqual(incoming);
    });
  });

  describe('mergeBatimentList', () => {
    it("fusionne par id et prend l'appartenance de la liste entrante", () => {
      const existing: BatimentListPerSite = {
        id: 'site-1',
        batiments: [
          batiment({ id: 'bat-1', emprise }),
          batiment({ id: 'bat-2', emprise }),
        ],
      };
      const incoming: BatimentListPerSite = {
        id: 'site-1',
        batiments: [batiment({ id: 'bat-1', nom: 'Renommé' }), batiment({ id: 'bat-3' })],
      };

      const result = BatimentUtils.mergeBatimentList(existing, incoming);

      expect(result.batiments.map((item) => item.id)).toEqual(['bat-1', 'bat-3']);
      expect(result.batiments[0]).toEqual({ ...incoming.batiments[0], emprise });
      expect(result.batiments[1].emprise).toBeUndefined();
    });

    it('retourne la liste entrante sans existant', () => {
      const incoming: BatimentListPerSite = { id: 'site-1', batiments: [batiment({})] };

      expect(BatimentUtils.mergeBatimentList(undefined, incoming)).toEqual(incoming);
    });
  });

  describe('replaceBatiment', () => {
    it('remplace le bâtiment en place en conservant son emprise', () => {
      const list: BatimentListPerSite = {
        id: 'site-1',
        batiments: [batiment({ id: 'bat-1', emprise }), batiment({ id: 'bat-2' })],
      };

      const result = BatimentUtils.replaceBatiment(
        list,
        batiment({ id: 'bat-1', nom: 'Renommé' }),
      );

      expect(result.batiments[0]).toEqual(
        batiment({ id: 'bat-1', nom: 'Renommé', emprise }),
      );
      expect(result.batiments[1]).toBe(list.batiments[1]);
    });

    it('laisse la liste inchangée pour un id inconnu', () => {
      const list: BatimentListPerSite = {
        id: 'site-1',
        batiments: [batiment({ id: 'bat-1' })],
      };

      expect(BatimentUtils.replaceBatiment(list, batiment({ id: 'bat-9' }))).toEqual(
        list,
      );
    });
  });

  describe('otherBatimentNames', () => {
    it('renvoie les noms des autres bâtiments', () => {
      const batiments = [
        batiment({ id: 'bat-1', nom: 'Mairie' }),
        batiment({ id: 'bat-2', nom: 'Annexe' }),
        batiment({ id: 'bat-3', nom: 'École' }),
      ];

      expect(BatimentUtils.otherBatimentNames(batiments, 'bat-2')).toEqual([
        'Mairie',
        'École',
      ]);
    });

    it('renvoie une liste vide sans autre bâtiment', () => {
      expect(
        BatimentUtils.otherBatimentNames([batiment({ id: 'bat-1' })], 'bat-1'),
      ).toEqual([]);
    });
  });
});
