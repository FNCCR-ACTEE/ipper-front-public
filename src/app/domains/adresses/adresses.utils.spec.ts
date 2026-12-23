import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { AdresseFields, AdresseSuggestion } from '@domains/adresses/adresses.models';
import { AdressePrincipale } from '@domains/sites/sites.models';
import { Point } from 'geojson';
import { AdresseBan } from '@domains/sites/site-creation.models';
import {
  BanSearchProperties,
  BanSearchResponse,
  RNB,
  RnbAdress,
} from '@domains/adresses/adresses.models';

describe('formatAdresse', () => {
  it('should format address with all fields (avec espace avant le suffixe)', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 10,
      rep: 'bis',
      nomVoie: 'Rue de la Paix',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const formatted = AdressesUtils.formatAdresse(adresse);

    expect(formatted).toBe('10 bis, Rue de la Paix 75001 Paris');
  });

  it('should format address without rep', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 25,
      rep: null,
      nomVoie: 'Avenue des Champs-Élysées',
      codePostal: '75008',
      codeInsee: '75008',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const formatted = AdressesUtils.formatAdresse(adresse);

    expect(formatted).toBe('25, Avenue des Champs-Élysées 75008 Paris');
  });

  it('should handle ter, quater, etc.', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-789',
      numero: 15,
      rep: 'ter',
      nomVoie: 'Rue du Faubourg Saint-Antoine',
      codePostal: '75011',
      codeInsee: '75011',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const formatted = AdressesUtils.formatAdresse(adresse);

    expect(formatted).toBe('15 ter, Rue du Faubourg Saint-Antoine 75011 Paris');
  });

  it('should return empty string for null address', () => {
    expect(AdressesUtils.formatAdresse(null)).toBe('');
  });
});

describe('formatRue', () => {
  it('should format street with suffixe (avec espace avant le suffixe)', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 10,
      rep: 'bis',
      nomVoie: 'Rue de la Paix',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const formatted = AdressesUtils.formatRue(adresse);

    expect(formatted).toBe('10 bis, Rue de la Paix');
  });

  it('should format street without rep', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 25,
      rep: null,
      nomVoie: 'Avenue des Champs-Élysées',
      codePostal: '75008',
      codeInsee: '75008',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const formatted = AdressesUtils.formatRue(adresse);

    expect(formatted).toBe('25, Avenue des Champs-Élysées');
  });

  it('should return empty string for null address', () => {
    expect(AdressesUtils.formatRue(null)).toBe('');
  });

  it('should return only street name when numero is 0', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 0,
      rep: null,
      nomVoie: 'Place de la République',
      codePostal: '75003',
      codeInsee: '75003',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    expect(AdressesUtils.formatRue(adresse)).toBe('Place de la République');
  });

  it('should return empty string when nomVoie is empty', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 10,
      rep: null,
      nomVoie: '',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    expect(AdressesUtils.formatRue(adresse)).toBe('');
  });
});

describe('convertRnbAdresstoAdress', () => {
  it('should convert RNB address to AdresseBan', () => {
    const rnbAdress: RnbAdress = {
      cleInteropBan: 'addr-123',
      numero: '10',
      rep: 'bis',
      nomVoie: 'Rue de Test',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
    };

    const position: Point = {
      type: 'Point',
      coordinates: [2.35, 48.85],
    };

    const result = AdressesUtils.convertRnbAdresstoAdress(rnbAdress, position);

    expect(result).toEqual({
      cleInteropBan: 'addr-123',
      codeInsee: '75001',
      codePostal: '75001',
      nomCommune: 'Paris',
      nomVoie: 'Rue de Test',
      numero: 10,
      rep: 'bis',
      position: position,
    });
  });

  it('should convert numeric numero to number', () => {
    const rnbAdress: RnbAdress = {
      cleInteropBan: 'addr-456',
      numero: '25',
      rep: '',
      nomVoie: 'Avenue Test',
      codePostal: '75002',
      codeInsee: '75002',
      nomCommune: 'Paris',
    };

    const position: Point = {
      type: 'Point',
      coordinates: [2.36, 48.86],
    };

    const result = AdressesUtils.convertRnbAdresstoAdress(rnbAdress, position);

    expect(result.numero).toBe(25);
    expect(typeof result.numero).toBe('number');
  });

  it('should handle empty rep', () => {
    const rnbAdress: RnbAdress = {
      cleInteropBan: 'addr-789',
      numero: '1',
      rep: '',
      nomVoie: 'Place Test',
      codePostal: '75003',
      codeInsee: '75003',
      nomCommune: 'Paris',
    };

    const position: Point = {
      type: 'Point',
      coordinates: [2.37, 48.87],
    };

    const result = AdressesUtils.convertRnbAdresstoAdress(rnbAdress, position);

    expect(result.rep).toBe('');
  });
});

describe('getAdressOption', () => {
  it('should create address option with all fields (avec espace avant le suffixe)', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-123',
      numero: 10,
      rep: 'bis',
      nomVoie: 'Rue de la Paix',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const option = AdressesUtils.getAdressOption(adresse);

    expect(option).toEqual({
      label: '10 bis, Rue de la Paix',
      value: 'ban-123',
      commune: '75001 Paris',
    });
  });

  it('should create address option without rep', () => {
    const adresse: AdresseBan = {
      cleInteropBan: 'ban-456',
      numero: 25,
      rep: null,
      nomVoie: 'Avenue des Champs-Élysées',
      codePostal: '75008',
      codeInsee: '75008',
      nomCommune: 'Paris',
      position: { type: 'Point', coordinates: [2.35, 48.85] },
    };

    const option = AdressesUtils.getAdressOption(adresse);

    expect(option.label).toBe('25, Avenue des Champs-Élysées');
    expect(option.value).toBe('ban-456');
    expect(option.commune).toBe('75008 Paris');
  });
});

describe('mapAndGroupAdresses', () => {
  const point: Point = { type: 'Point', coordinates: [2.35, 48.85] };

  function makeRnb(rnbId: string, adresses: RnbAdress[]): RNB {
    return {
      rnbId,
      adresses,
      emprise: {
        type: 'Polygon',
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      },
      position: point,
    };
  }

  function makeRnbAdress(
    cleInteropBan: string,
    banId: string | null = cleInteropBan,
  ): RnbAdress {
    return {
      cleInteropBan: banId as string,
      numero: '10',
      rep: '',
      nomVoie: 'Rue Test',
      codePostal: '75001',
      codeInsee: '75001',
      nomCommune: 'Paris',
    };
  }

  it('should map a single RNB response with one batiment', () => {
    const rnbResponses = [makeRnb('R1', [makeRnbAdress('addr-1')])];
    const params = { siteId: 'site-1', rnbs: [{ rnb: 'R1', batId: 'bat-A' }] };

    const result = AdressesUtils.mapAndGroupAdresses(rnbResponses, params);

    expect(result.length).toBe(1);
    expect(result[0].id).toBe('addr-1');
    expect(result[0].siteId).toBe('site-1');
    expect(result[0].batIds).toEqual(['bat-A']);
    expect(result[0].point).toEqual(point);
  });

  it('should merge batIds when two batiments share the same address', () => {
    const sharedAdress = makeRnbAdress('addr-shared');
    const rnbResponses = [makeRnb('R1', [sharedAdress]), makeRnb('R2', [sharedAdress])];
    const params = {
      siteId: 'site-1',
      rnbs: [
        { rnb: 'R1', batId: 'bat-A' },
        { rnb: 'R2', batId: 'bat-B' },
      ],
    };

    const result = AdressesUtils.mapAndGroupAdresses(rnbResponses, params);

    expect(result.length).toBe(1);
    expect(result[0].id).toBe('addr-shared');
    expect(result[0].batIds).toEqual(['bat-A', 'bat-B']);
  });

  it('should filter out addresses with null cleInteropBan', () => {
    const rnbResponses = [
      makeRnb('R1', [
        makeRnbAdress('addr-ok', 'ban-123'),
        makeRnbAdress('addr-null', null),
      ]),
    ];
    const params = { siteId: 'site-1', rnbs: [{ rnb: 'R1', batId: 'bat-A' }] };

    const result = AdressesUtils.mapAndGroupAdresses(rnbResponses, params);

    expect(result.length).toBe(1);
    expect(result[0].id).toBe('ban-123');
  });

  it('should return empty array for empty response', () => {
    const result = AdressesUtils.mapAndGroupAdresses([], { siteId: 'site-1', rnbs: [] });

    expect(result).toEqual([]);
  });

  it('should deduplicate batIds when same batiment appears via multiple rnbs', () => {
    const adress = makeRnbAdress('addr-1');
    const rnbResponses = [makeRnb('R1', [adress]), makeRnb('R2', [adress])];
    const params = {
      siteId: 'site-1',
      rnbs: [
        { rnb: 'R1', batId: 'bat-A' },
        { rnb: 'R2', batId: 'bat-A' },
      ],
    };

    const result = AdressesUtils.mapAndGroupAdresses(rnbResponses, params);

    expect(result.length).toBe(1);
    expect(result[0].batIds).toEqual(['bat-A']);
  });
});

describe('resolveAdresse', () => {
  const ban: AdressePrincipale = {
    cleInteropBan: '69382_1234_00012',
    numero: 12,
    rep: null,
    nomVoie: 'Rue de la Paix',
    codePostal: '69002',
    codeInsee: '69382',
    nomCommune: 'Lyon',
  };
  const importAdresse = { label: '2, Rue B', codePostal: '69002', nomCommune: 'Lyon' };
  const empty: AdresseFields = {
    adressePrincipale: null,
    adresseManuelle: null,
    adresseImport: null,
  };

  it('prefers the BAN address over manual and import ones', () => {
    const resolue = AdressesUtils.resolveAdresse({
      adressePrincipale: ban,
      adresseManuelle: '1 chemin manuel',
      adresseImport: importAdresse,
    });

    expect(resolue).toEqual({ source: 'ban', adresse: ban });
  });

  it('uses the trimmed manual address when there is no BAN address', () => {
    const resolue = AdressesUtils.resolveAdresse({
      ...empty,
      adresseManuelle: '  1 chemin manuel  ',
      adresseImport: importAdresse,
    });

    expect(resolue).toEqual({ source: 'manuelle', adresse: '1 chemin manuel' });
  });

  it('falls back to the import address when the manual address is blank', () => {
    const resolue = AdressesUtils.resolveAdresse({
      ...empty,
      adresseManuelle: '   ',
      adresseImport: importAdresse,
    });

    expect(resolue).toEqual({ source: 'import', adresse: importAdresse });
  });

  it('treats an import address with only a commune as filled', () => {
    const adresseImport = { label: null, codePostal: '94300', nomCommune: 'Vincennes' };

    const resolue = AdressesUtils.resolveAdresse({ ...empty, adresseImport });

    expect(resolue).toEqual({ source: 'import', adresse: adresseImport });
    expect(AdressesUtils.formatAdresseResolue(resolue)).toBe('94300 Vincennes');
    expect(AdressesUtils.formatRueResolue(resolue)).toBeNull();
    expect(AdressesUtils.formatCommuneResolue(resolue)).toBe('Vincennes (94300)');
  });

  it('returns null when the import address is empty', () => {
    const resolue = AdressesUtils.resolveAdresse({
      ...empty,
      adresseImport: { label: null, codePostal: null, nomCommune: null },
    });

    expect(resolue).toBeNull();
  });

  it('returns null when no address is filled', () => {
    expect(AdressesUtils.resolveAdresse(empty)).toBeNull();
    expect(AdressesUtils.formatAdresseResolue(null)).toBeNull();
    expect(AdressesUtils.formatRueResolue(null)).toBeNull();
    expect(AdressesUtils.formatCommuneResolue(null)).toBeNull();
  });

  it('formats a BAN address as full address, street and commune', () => {
    const resolue = AdressesUtils.resolveAdresse({ ...empty, adressePrincipale: ban });

    expect(AdressesUtils.formatAdresseResolue(resolue)).toBe(
      '12, Rue de la Paix 69002 Lyon',
    );
    expect(AdressesUtils.formatRueResolue(resolue)).toBe('12, Rue de la Paix');
    expect(AdressesUtils.formatCommuneResolue(resolue)).toBe('Lyon (69002)');
  });

  it('formats a manual address as is, without commune', () => {
    const resolue = AdressesUtils.resolveAdresse({
      ...empty,
      adresseManuelle: '1 chemin manuel 06300 Nice',
    });

    expect(AdressesUtils.formatAdresseResolue(resolue)).toBe(
      '1 chemin manuel 06300 Nice',
    );
    expect(AdressesUtils.formatRueResolue(resolue)).toBe('1 chemin manuel 06300 Nice');
    expect(AdressesUtils.formatCommuneResolue(resolue)).toBeNull();
  });

  it('formats a distance in meters under 1000 m and in kilometers from 1000 m', () => {
    expect(AdressesUtils.formatDistance(0)).toBe('0 m');
    expect(AdressesUtils.formatDistance(5.9)).toBe('6 m');
    expect(AdressesUtils.formatDistance(950)).toBe('950 m');
    expect(AdressesUtils.formatDistance(999.4)).toBe('999 m');
    expect(AdressesUtils.formatDistance(1000)).toBe('1,0 km');
    expect(AdressesUtils.formatDistance(3200)).toBe('3,2 km');
  });

  it('maps suggestions in API order, with a green or yellow type and at most 10 items', () => {
    const items = [
      suggestion('ban-green', 'rattachee_rnb', 0, 12, 'Rue des Lilas'),
      suggestion('ban-yellow', 'proximite_parcelle', 3200, 14, 'Rue des Lilas'),
      suggestion('ban-green', 'proximite_parcelle', 50, 99, 'Doublon'),
      suggestion('ban-red', 'hors_perimetre', 8000, 1, 'Trop loin'),
      ...Array.from({ length: 12 }, (_, index) =>
        suggestion(
          `ban-${index}`,
          'proximite_parcelle',
          100 + index,
          index,
          'Rue du Pont',
        ),
      ),
    ];

    const options = AdressesUtils.toSuggestionOptions(items);

    expect(options).toHaveLength(10);
    expect(options.map((option) => option.value)).toEqual([
      'ban-green',
      'ban-yellow',
      'ban-0',
      'ban-1',
      'ban-2',
      'ban-3',
      'ban-4',
      'ban-5',
      'ban-6',
      'ban-7',
    ]);
    expect(options[0]).toEqual(
      expect.objectContaining({
        type: 'rattachee_rnb',
        rue: '12, Rue des Lilas',
        commune: '12350 Villecomtal',
        distanceLabel: '0 m',
        label: '12, Rue des Lilas 12350 Villecomtal',
      }),
    );
    expect(options[1].type).toBe('proximite_parcelle');
    expect(options[1].distanceLabel).toBe('3,2 km');
  });

  it('formats an import address as label, postal code and commune', () => {
    const resolue = AdressesUtils.resolveAdresse({
      ...empty,
      adresseImport: importAdresse,
    });

    expect(AdressesUtils.formatAdresseResolue(resolue)).toBe('2, Rue B 69002 Lyon');
    expect(AdressesUtils.formatRueResolue(resolue)).toBe('2, Rue B');
    expect(AdressesUtils.formatCommuneResolue(resolue)).toBe('Lyon (69002)');
  });
});

describe('adresse suggestions', () => {
  it('ne charge pas les suggestions tant que la source est inactive', () => {
    expect(
      AdressesUtils.suggestionQuery(false, {
        references: ['94001000AB0001'],
        rnbIds: ['rnb-1'],
      }),
    ).toBeUndefined();
  });

  it('envoie les références cadastrales plutôt que les rnb lorsqu’elles existent', () => {
    expect(
      AdressesUtils.suggestionQuery(true, {
        references: [' 94001000AB0001 ', '94001000AB0001', null, ''],
        rnbIds: ['rnb-1'],
      }),
    ).toEqual({ references: ['94001000AB0001'] });
  });

  it('retombe sur les rnb sans référence cadastrale', () => {
    expect(
      AdressesUtils.suggestionQuery(true, {
        references: ['  '],
        rnbIds: ['rnb-1', 'rnb-1', 'rnb-2'],
      }),
    ).toEqual({ rnbIds: ['rnb-1', 'rnb-2'] });
  });

  it('lance une requête vide pour pouvoir afficher l’absence de suggestion', () => {
    expect(AdressesUtils.suggestionQuery(true, { references: [], rnbIds: [] })).toEqual({
      references: [],
    });
  });

  it('limite chaque famille à 50 identifiants', () => {
    const references = Array.from({ length: 55 }, (_, index) => `REF-${index}`);
    const query = AdressesUtils.suggestionQuery(true, { references });

    expect(query && 'references' in query ? query.references : []).toHaveLength(50);
  });

  it('n’appelle pas l’API pour une requête vide et avale les erreurs', async () => {
    let calls = 0;
    const fetchSuggestions = async () => {
      calls += 1;
      throw new Error('réseau');
    };

    await expect(
      AdressesUtils.loadSuggestions({ references: [] }, fetchSuggestions),
    ).resolves.toEqual([]);
    expect(calls).toBe(0);

    await expect(
      AdressesUtils.loadSuggestions({ rnbIds: ['rnb-1'] }, fetchSuggestions),
    ).resolves.toEqual([]);
    expect(calls).toBe(1);
  });

  it('considère la liste vide seulement après chargement, sans adresse affichable', () => {
    const resolved = {
      status: () => 'resolved' as const,
      value: () => [] as AdresseSuggestion[],
    };
    const withOption = {
      status: () => 'resolved' as const,
      value: () => [suggestion('ban-1', 'rattachee_rnb', 10, 1, 'Rue A')],
    };

    expect(AdressesUtils.isSuggestionsEmpty(false, resolved)).toBe(false);
    expect(
      AdressesUtils.isSuggestionsEmpty(true, {
        status: () => 'loading',
        value: () => [],
      }),
    ).toBe(false);
    expect(AdressesUtils.isSuggestionsEmpty(true, resolved)).toBe(true);
    expect(
      AdressesUtils.isSuggestionsEmpty(true, {
        status: () => 'error',
        value: () => [],
      }),
    ).toBe(true);
    expect(AdressesUtils.isSuggestionsEmpty(true, withOption)).toBe(false);
  });

  it('ne relance pas le chargement quand la requête reste identique', async () => {
    TestBed.configureTestingModule({});
    const references = signal(['REF-1']);
    const touch = signal(0);
    let calls = 0;

    const suggestions = TestBed.runInInjectionContext(() =>
      AdressesUtils.adresseSuggestionsResource({
        enabled: () => true,
        references: () => {
          touch();
          return references();
        },
        rnbIds: () => ['rnb-1'],
        fetchSuggestions: async () => {
          calls += 1;
          return [suggestion('ban-1', 'rattachee_rnb', 10, 1, 'Rue A')];
        },
      }),
    );

    TestBed.flushEffects();
    await vi.waitUntil(() => suggestions.status() === 'resolved');
    expect(calls).toBe(1);
    expect(suggestions.value()).toHaveLength(1);

    touch.set(1);
    TestBed.flushEffects();
    await Promise.resolve();

    expect(calls).toBe(1);
    expect(suggestions.value()).toHaveLength(1);

    references.set(['REF-2']);
    TestBed.flushEffects();
    await vi.waitUntil(() => calls === 2 && suggestions.status() === 'resolved');
    suggestions.destroy();
  });
});

function suggestion(
  cleInteropBan: string,
  type: string,
  distanceM: number,
  numero: number,
  nomVoie: string,
): AdresseSuggestion {
  return {
    type,
    distanceM,
    adresse: {
      cleInteropBan,
      numero,
      nomVoie,
      codePostal: '12350',
      codeInsee: '12299',
      nomCommune: 'Villecomtal',
    },
  };
}

describe('RNB des parcelles', () => {
  const position: Point = { type: 'Point', coordinates: [2.35, 48.85] };
  const createRnb = (rnbId: string, cleInteropBan = `ban-${rnbId}`): RNB => ({
    rnbId,
    adresses: [
      {
        cleInteropBan,
        codeInsee: '75056',
        nomCommune: 'Paris',
        codePostal: '75001',
        nomVoie: 'Rue de Rivoli',
        numero: '10',
        rep: '',
      },
    ],
    emprise: {
      type: 'Polygon',
      coordinates: [
        [
          [2.35, 48.85],
          [2.36, 48.85],
          [2.36, 48.86],
          [2.35, 48.85],
        ],
      ],
    },
    position,
  });

  const rnbsByParcelle = {
    REF001: [createRnb('rnb-1'), createRnb('rnb-2')],
    REF002: [createRnb('rnb-2'), createRnb('rnb-3')],
    REF003: [createRnb('rnb-4')],
  };

  describe('toRnbFeatures', () => {
    it('should keep only the RNB of the given parcelles, in their order', () => {
      const features = AdressesUtils.toRnbFeatures(['REF002', 'REF001'], rnbsByParcelle);

      expect(features.map((f) => [f.properties.id, f.properties.parcelleId])).toEqual([
        ['rnb-2', 'REF002'],
        ['rnb-3', 'REF002'],
        ['rnb-1', 'REF001'],
      ]);
    });

    it('should convert the emprise to a MultiPolygon and keep the position', () => {
      const [rnbFeature] = AdressesUtils.toRnbFeatures(['REF003'], rnbsByParcelle);

      expect(rnbFeature.geometry.type).toBe('MultiPolygon');
      expect(rnbFeature.properties.point).toEqual(position);
    });

    it('should ignore the parcelles whose RNB are not loaded', () => {
      expect(AdressesUtils.toRnbFeatures(['REF999'], rnbsByParcelle)).toEqual([]);
    });
  });

  describe('toAdresseListPerRnb', () => {
    it('should give each RNB of the parcelles its converted addresses once', () => {
      const adresses = AdressesUtils.toAdresseListPerRnb(
        ['REF001', 'REF002'],
        rnbsByParcelle,
      );

      expect([...adresses.keys()]).toEqual(['rnb-1', 'rnb-2', 'rnb-3']);
      expect(adresses.get('rnb-2')).toEqual([
        AdressesUtils.convertRnbAdresstoAdress(createRnb('rnb-2').adresses[0], position),
      ]);
    });
  });
});

describe('toBanAdresses', () => {
  const feature = (
    properties: Partial<BanSearchProperties>,
    coordinates: [number, number] = [2.2901, 49.897447],
  ): BanSearchResponse['features'][number] => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates },
    properties: {
      id: '80021_6590_00008',
      label: '8 Boulevard du Port 80000 Amiens',
      housenumber: '8',
      street: 'Boulevard du Port',
      name: '8 Boulevard du Port',
      postcode: '80000',
      citycode: '80021',
      city: 'Amiens',
      type: 'housenumber',
      ...properties,
    },
  });

  it('should map a BAN search result to an address with its BAN key and position', () => {
    const response: BanSearchResponse = {
      type: 'FeatureCollection',
      features: [feature({})],
    };

    expect(AdressesUtils.toBanAdresses(response)).toEqual([
      {
        cleInteropBan: '80021_6590_00008',
        numero: 8,
        rep: null,
        nomVoie: 'Boulevard du Port',
        codePostal: '80000',
        codeInsee: '80021',
        nomCommune: 'Amiens',
        position: { type: 'Point', coordinates: [2.2901, 49.897447] },
      },
    ]);
  });

  it('should split the repetition index from the house number', () => {
    const response: BanSearchResponse = {
      type: 'FeatureCollection',
      features: [feature({ id: '89024_3780_00001_bis', housenumber: '1bis' })],
    };

    const [adresse] = AdressesUtils.toBanAdresses(response);

    expect(adresse.numero).toBe(1);
    expect(adresse.rep).toBe('bis');
  });

  it('should ignore results without house number', () => {
    const response: BanSearchResponse = {
      type: 'FeatureCollection',
      features: [feature({ id: '69387_3745', housenumber: undefined, type: 'street' })],
    };

    expect(AdressesUtils.toBanAdresses(response)).toEqual([]);
  });

  it('should use the name when the street is missing', () => {
    const response: BanSearchResponse = {
      type: 'FeatureCollection',
      features: [feature({ street: undefined, name: 'Lieu-dit Les Vignes' })],
    };

    expect(AdressesUtils.toBanAdresses(response)[0].nomVoie).toBe('Lieu-dit Les Vignes');
  });
});

describe('banSearchResource', () => {
  const adresse: AdresseBan = {
    cleInteropBan: '80021_6590_00008',
    numero: 8,
    rep: null,
    nomVoie: 'Boulevard du Port',
    codePostal: '80000',
    codeInsee: '80021',
    nomCommune: 'Amiens',
    position: null,
  };

  it('should not search below the minimum length', async () => {
    const text = signal('8 ');
    const search = vi.fn().mockResolvedValue([adresse]);
    const results = TestBed.runInInjectionContext(() =>
      AdressesUtils.banSearchResource({ text, search }),
    );

    TestBed.flushEffects();
    await Promise.resolve();

    expect(search).not.toHaveBeenCalled();
    expect(results.value()).toEqual([]);
    results.destroy();
  });

  it('should search the trimmed text and expose the results', async () => {
    const text = signal(' 8 bd du port ');
    const search = vi.fn().mockResolvedValue([adresse]);
    const results = TestBed.runInInjectionContext(() =>
      AdressesUtils.banSearchResource({ text, search }),
    );

    TestBed.flushEffects();
    await vi.waitUntil(() => results.status() === 'resolved');

    expect(search).toHaveBeenCalledWith('8 bd du port');
    expect(results.value()).toEqual([adresse]);
    results.destroy();
  });

  it('should only search the last text typed within the debounce delay', async () => {
    const text = signal('8 bd');
    const search = vi.fn().mockResolvedValue([adresse]);
    const results = TestBed.runInInjectionContext(() =>
      AdressesUtils.banSearchResource({ text, search }),
    );

    TestBed.flushEffects();
    text.set('8 bd du port');
    TestBed.flushEffects();
    await vi.waitUntil(() => results.status() === 'resolved');

    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('8 bd du port');
    results.destroy();
  });

  it('should expose no result when the search fails', async () => {
    const text = signal('8 bd du port');
    const search = vi.fn().mockRejectedValue(new Error('network'));
    const results = TestBed.runInInjectionContext(() =>
      AdressesUtils.banSearchResource({ text, search }),
    );

    TestBed.flushEffects();
    await vi.waitUntil(() => results.status() === 'resolved');

    expect(results.value()).toEqual([]);
    results.destroy();
  });
});
