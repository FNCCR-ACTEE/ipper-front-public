import { Feature, MultiPolygon } from 'geojson';
import {
  BUILDINGS_COLORS,
  RNBFeatureProperties,
} from '@domains/sites/site-creation.models';
import { BatimentFormModel, BatimentHpeFormModel, NiveauHpe } from './batiment.model';
import { INITIAL_BATIMENT_MODEL } from './batiment.schema';
import { BatimentFormUtils } from './batiment-form.utils';

function batiment(id: string, nom: string, rnbs: string[] = []): BatimentFormModel {
  return { ...INITIAL_BATIMENT_MODEL, id, nom, rnbs };
}

function rnbFeature(
  id: string,
  coordinates: MultiPolygon['coordinates'] = [],
): Feature<MultiPolygon, RNBFeatureProperties> {
  return {
    type: 'Feature',
    geometry: { type: 'MultiPolygon', coordinates },
    properties: { id, parcelleId: 'parcelle-1' },
  };
}

function square(x: number): MultiPolygon['coordinates'] {
  return [
    [
      [
        [x, 0],
        [x + 1, 0],
        [x + 1, 1],
        [x, 1],
        [x, 0],
      ],
    ],
  ];
}

describe('BatimentFormUtils', () => {
  describe('nextBatimentName', () => {
    it('should follow the highest « Bâtiment n » number', () => {
      expect(
        BatimentFormUtils.nextBatimentName(['Bâtiment 1', 'Mairie', 'Bâtiment 4']),
      ).toBe('Bâtiment 5');
    });

    it('should start at 1', () => {
      expect(BatimentFormUtils.nextBatimentName([])).toBe('Bâtiment 1');
    });
  });

  describe('fromRnbGroups', () => {
    it('should create one named batiment per group', () => {
      const batiments = BatimentFormUtils.fromRnbGroups([['rnb-1', 'rnb-2'], ['rnb-3']]);

      expect(batiments.map((b) => [b.nom, b.rnbs])).toEqual([
        ['Bâtiment 1', ['rnb-1', 'rnb-2']],
        ['Bâtiment 2', ['rnb-3']],
      ]);
      expect(new Set(batiments.map((b) => b.id)).size).toBe(2);
    });
  });

  describe('moveRnb', () => {
    const batiments = [
      batiment('bat-1', 'A', ['rnb-1']),
      batiment('bat-2', 'B', ['rnb-2']),
    ];

    it('should move the RNB to the target batiment', () => {
      const result = BatimentFormUtils.moveRnb(batiments, 'rnb-1', 'bat-2');

      expect(result.map((b) => b.rnbs)).toEqual([[], ['rnb-2', 'rnb-1']]);
    });

    it('should dissociate the RNB', () => {
      const result = BatimentFormUtils.moveRnb(batiments, 'rnb-1', 'dissociated');

      expect(result.map((b) => b.rnbs)).toEqual([[], ['rnb-2']]);
    });
  });

  describe('createBatimentFromRnb', () => {
    it('should create a batiment holding only that RNB', () => {
      const result = BatimentFormUtils.createBatimentFromRnb(
        [batiment('bat-1', 'Bâtiment 1', ['rnb-1', 'rnb-2'])],
        'rnb-2',
      );

      expect(result.map((b) => [b.nom, b.rnbs])).toEqual([
        ['Bâtiment 1', ['rnb-1']],
        ['Bâtiment 2', ['rnb-2']],
      ]);
    });
  });

  describe('renameBatiment / deleteBatiment', () => {
    const batiments = [batiment('bat-1', 'A'), batiment('bat-2', 'B')];

    it('should rename only the given batiment', () => {
      expect(
        BatimentFormUtils.renameBatiment(batiments, 'bat-2', 'Mairie').map((b) => b.nom),
      ).toEqual(['A', 'Mairie']);
    });

    it('should delete the given batiment', () => {
      expect(
        BatimentFormUtils.deleteBatiment(batiments, 'bat-1').map((b) => b.id),
      ).toEqual(['bat-2']);
    });
  });

  describe('modifiedBatimentIds', () => {
    const initial = [
      batiment('bat-a', 'A', ['rnb-1', 'rnb-2']),
      batiment('bat-b', 'B', ['rnb-3']),
      batiment('bat-x', 'X', []),
    ];

    it('should flag both batiments when an RNB moves from A to B', () => {
      const current = BatimentFormUtils.moveRnb(initial, 'rnb-1', 'bat-b');

      expect(BatimentFormUtils.modifiedBatimentIds(initial, current)).toEqual(
        new Set(['bat-a', 'bat-b']),
      );
    });

    it('should flag the batiment receiving a dissociated RNB', () => {
      const withDissociated = [batiment('bat-x', 'X', [])];
      const current = BatimentFormUtils.moveRnb(withDissociated, 'rnb-9', 'bat-x');

      expect(BatimentFormUtils.modifiedBatimentIds(withDissociated, current)).toEqual(
        new Set(['bat-x']),
      );
    });

    it('should flag the batiment losing a dissociated RNB', () => {
      const current = BatimentFormUtils.moveRnb(initial, 'rnb-3', 'dissociated');

      expect(BatimentFormUtils.modifiedBatimentIds(initial, current)).toEqual(
        new Set(['bat-b']),
      );
    });

    it('should flag both batiments when an RNB transits through the dissociated list', () => {
      const dissociated = BatimentFormUtils.moveRnb(initial, 'rnb-1', 'dissociated');
      const current = BatimentFormUtils.moveRnb(dissociated, 'rnb-1', 'bat-b');

      expect(BatimentFormUtils.modifiedBatimentIds(initial, current)).toEqual(
        new Set(['bat-a', 'bat-b']),
      );
    });

    it('should flag nothing once the RNB is back to its initial batiment', () => {
      const moved = BatimentFormUtils.moveRnb(initial, 'rnb-1', 'bat-b');
      const current = BatimentFormUtils.moveRnb(moved, 'rnb-1', 'bat-a');

      expect(BatimentFormUtils.modifiedBatimentIds(initial, current).size).toBe(0);
    });
  });

  describe('newBatimentIds', () => {
    it('should return the batiments absent from the initial repartition', () => {
      const initial = [batiment('bat-a', 'A', ['rnb-1', 'rnb-2'])];
      const current = BatimentFormUtils.createBatimentFromRnb(initial, 'rnb-2');

      expect(BatimentFormUtils.newBatimentIds(initial, current)).toEqual(
        new Set([current[1].id]),
      );
    });
  });

  describe('toRnbFeatureList', () => {
    it('should group features by batiment and collect the unassigned ones', () => {
      const list = BatimentFormUtils.toRnbFeatureList(
        [batiment('bat-1', 'A', ['rnb-2']), batiment('bat-2', 'B')],
        [rnbFeature('rnb-1'), rnbFeature('rnb-2')],
      );

      expect([...list.keys()]).toEqual(['bat-1', 'bat-2', 'dissociated']);
      expect(list.get('bat-1')?.map((f) => f.properties.id)).toEqual(['rnb-2']);
      expect(list.get('bat-2')).toEqual([]);
      expect(list.get('dissociated')?.map((f) => f.properties.id)).toEqual(['rnb-1']);
    });

    it('should omit the dissociated key when every RNB is assigned', () => {
      const list = BatimentFormUtils.toRnbFeatureList(
        [batiment('bat-1', 'A', ['rnb-1'])],
        [rnbFeature('rnb-1')],
      );

      expect(list.has('dissociated')).toBe(false);
    });
  });

  describe('withMergedEmprises', () => {
    it('should merge the RNB shapes of each batiment into its emprise', () => {
      const [merged, single, empty] = BatimentFormUtils.withMergedEmprises(
        [
          batiment('bat-1', 'A', ['rnb-1', 'rnb-2']),
          batiment('bat-2', 'B', ['rnb-3']),
          batiment('bat-3', 'C'),
        ],
        [
          rnbFeature('rnb-1', square(0)),
          rnbFeature('rnb-2', square(1)),
          rnbFeature('rnb-3', square(5)),
        ],
      );

      expect(merged.emprise.type).toBe('MultiPolygon');
      expect(merged.emprise.coordinates).toHaveLength(1);
      expect(single.emprise.coordinates).toEqual(square(5));
      expect(empty.emprise).toEqual(INITIAL_BATIMENT_MODEL.emprise);
    });
  });

  describe('toBatimentFeatureList', () => {
    it('should expose one feature per batiment having an emprise', () => {
      const list = BatimentFormUtils.toBatimentFeatureList([
        {
          ...batiment('bat-1', 'A'),
          emprise: { type: 'MultiPolygon', coordinates: square(0) },
        },
        batiment('bat-2', 'B'),
      ]);

      expect([...list.keys()]).toEqual(['bat-1']);
      expect(list.get('bat-1')?.[0].id).toBe('bat-1');
    });
  });

  describe('assignColors', () => {
    it('should keep previous colors and give new batiments the first free one', () => {
      const previous = new Map([['bat-2', BUILDINGS_COLORS[1]]]);

      const colors = BatimentFormUtils.assignColors(['bat-2', 'bat-3'], previous);

      expect(colors.get('bat-2')).toBe(BUILDINGS_COLORS[1]);
      expect(colors.get('bat-3')).toBe(BUILDINGS_COLORS[0]);
    });
  });
});

const EMPTY_DETAILS: Omit<BatimentHpeFormModel, 'niveauHpe'> = {
  niveauHpeEnCours: {
    referenceAudit: '',
    dateRealisationAudit: null,
    dateEnvisageeAtteinteHpe: null,
  },
  niveauHpeAtteint: {
    dateAtteinteHpe: null,
  },
};

describe('BatimentFormUtils.toBatimentHpeData', () => {
  it('envoie null pour les détails absents du niveau "en cours"', () => {
    expect(
      BatimentFormUtils.toBatimentHpeData({
        niveauHpe: NiveauHpe.EnCours,
        ...EMPTY_DETAILS,
      }),
    ).toEqual({
      niveauHpe: NiveauHpe.EnCours,
      referenceAudit: null,
      dateRealisationAudit: null,
      dateEnvisageeAtteinteHpe: null,
    });
  });

  it('envoie null pour la date absente du niveau "atteint"', () => {
    expect(
      BatimentFormUtils.toBatimentHpeData({
        niveauHpe: NiveauHpe.Atteint,
        ...EMPTY_DETAILS,
      }),
    ).toEqual({
      niveauHpe: NiveauHpe.Atteint,
      dateAtteinteHpe: null,
    });
  });

  it('formate les détails renseignés du niveau "en cours"', () => {
    expect(
      BatimentFormUtils.toBatimentHpeData({
        ...EMPTY_DETAILS,
        niveauHpe: NiveauHpe.EnCours,
        niveauHpeEnCours: {
          referenceAudit: 'AUDIT-001',
          dateRealisationAudit: new Date(2024, 0, 15),
          dateEnvisageeAtteinteHpe: new Date(2025, 5, 30),
        },
      }),
    ).toEqual({
      niveauHpe: NiveauHpe.EnCours,
      referenceAudit: 'AUDIT-001',
      dateRealisationAudit: '2024-01-15',
      dateEnvisageeAtteinteHpe: '2025-06-30',
    });
  });

  it('formate la date renseignée du niveau "atteint"', () => {
    expect(
      BatimentFormUtils.toBatimentHpeData({
        ...EMPTY_DETAILS,
        niveauHpe: NiveauHpe.Atteint,
        niveauHpeAtteint: { dateAtteinteHpe: new Date(2023, 8, 1) },
      }),
    ).toEqual({
      niveauHpe: NiveauHpe.Atteint,
      dateAtteinteHpe: '2023-09-01',
    });
  });

  it('ne transmet que le niveau pour "non atteint"', () => {
    expect(
      BatimentFormUtils.toBatimentHpeData({
        niveauHpe: NiveauHpe.NonAtteint,
        ...EMPTY_DETAILS,
      }),
    ).toEqual({ niveauHpe: NiveauHpe.NonAtteint });
  });
});

describe('BatimentFormUtils.toHpeDataWithoutDetails', () => {
  it('construit les données HPE du niveau choisi avec des détails vides', () => {
    expect(BatimentFormUtils.toHpeDataWithoutDetails(NiveauHpe.NonAtteint)).toEqual({
      niveauHpe: NiveauHpe.NonAtteint,
    });
    expect(BatimentFormUtils.toHpeDataWithoutDetails(NiveauHpe.EnCours)).toEqual({
      niveauHpe: NiveauHpe.EnCours,
      referenceAudit: null,
      dateRealisationAudit: null,
      dateEnvisageeAtteinteHpe: null,
    });
    expect(BatimentFormUtils.toHpeDataWithoutDetails(NiveauHpe.Atteint)).toEqual({
      niveauHpe: NiveauHpe.Atteint,
      dateAtteinteHpe: null,
    });
  });
});
