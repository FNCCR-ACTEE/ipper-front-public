import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';

import { RNBFeatureProperties } from '@domains/sites/site-creation.models';
import { areContiguous, regroupRnbIds, sharedSegmentLength } from './rnb-grouping.utils';

const ORIGIN_LON = 2.25;
const ORIGIN_LAT = 48.92;
const METERS_PER_DEGREE_LAT = 111_195;

function at(x: number, y: number): Position {
  const metersPerDegreeLon =
    METERS_PER_DEGREE_LAT * Math.cos((ORIGIN_LAT * Math.PI) / 180);
  return [ORIGIN_LON + x / metersPerDegreeLon, ORIGIN_LAT + y / METERS_PER_DEGREE_LAT];
}

function rectangleRing(x0: number, y0: number, x1: number, y1: number): Position[] {
  return [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)];
}

function rnb(
  id: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Feature<MultiPolygon, RNBFeatureProperties> {
  return {
    type: 'Feature',
    geometry: { type: 'MultiPolygon', coordinates: [[rectangleRing(x0, y0, x1, y1)]] },
    properties: { id, parcelleId: 'parcelle-1' },
  };
}

function normalize(groups: string[][]): string[][] {
  return groups
    .map((group) => [...group].sort())
    .sort((a, b) => a[0].localeCompare(b[0]));
}

describe('rnb-grouping.utils', () => {
  describe('sharedSegmentLength', () => {
    it('returns the full wall when both corners are shared', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0, 0), at(0, 10))).toBeCloseTo(
        10,
        1,
      );
    });

    it('returns the shared wall when only one corner is shared', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0, 0), at(0, 15))).toBeCloseTo(
        10,
        1,
      );
    });

    it('returns the overlap of shifted walls', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0, 2), at(0, 15))).toBeCloseTo(
        8,
        1,
      );
    });

    it('returns the shorter wall when it is included in the other', () => {
      expect(sharedSegmentLength(at(0, 2), at(0, 8), at(0, 0), at(0, 10))).toBeCloseTo(
        6,
        1,
      );
    });

    it('returns 0 for end-to-end walls', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0, 10), at(0, 20))).toBeCloseTo(
        0,
        1,
      );
    });

    it('returns 0 for parallel walls 50 cm apart', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0.5, 0), at(0.5, 10))).toBe(0);
    });

    it('returns the shared wall when the walls run in opposite directions', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0, 15), at(0, 0))).toBeCloseTo(
        10,
        1,
      );
    });

    it('returns 0 for perpendicular walls', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 10), at(0, 0), at(10, 0))).toBe(0);
    });

    it('returns 0 when the first wall has no length', () => {
      expect(sharedSegmentLength(at(0, 0), at(0, 0), at(0, 0), at(0, 10))).toBe(0);
    });
  });

  describe('areContiguous', () => {
    it('accepts Polygon geometries', () => {
      const a: Polygon = { type: 'Polygon', coordinates: [rectangleRing(0, 0, 10, 10)] };
      const b: Polygon = { type: 'Polygon', coordinates: [rectangleRing(10, 0, 20, 10)] };

      expect(areContiguous(a, b)).toBe(true);
    });
  });

  describe('regroupRnbIds', () => {
    it('returns no group without RNB', () => {
      expect(regroupRnbIds([])).toEqual([]);
    });

    it('returns one group for a single RNB', () => {
      expect(regroupRnbIds([rnb('a', 0, 0, 10, 10)])).toEqual([['a']]);
    });

    it('keeps distant RNB apart', () => {
      expect(regroupRnbIds([rnb('a', 0, 0, 10, 10), rnb('b', 50, 0, 60, 10)])).toEqual([
        ['a'],
        ['b'],
      ]);
    });

    it('groups RNB sharing a whole wall', () => {
      const groups = regroupRnbIds([rnb('a', 0, 0, 10, 10), rnb('b', 10, 0, 20, 10)]);

      expect(normalize(groups)).toEqual([['a', 'b']]);
    });

    it('groups RNB sharing a 12 m wall with a single common corner', () => {
      const groups = regroupRnbIds([rnb('a', 0, 0, 10, 12), rnb('b', 10, 0, 18, 20)]);

      expect(normalize(groups)).toEqual([['a', 'b']]);
    });

    it('groups RNB whose walls are shifted but overlap by more than 4 m', () => {
      const groups = regroupRnbIds([rnb('a', 0, 0, 10, 10), rnb('b', 10, 2, 20, 15)]);

      expect(normalize(groups)).toEqual([['a', 'b']]);
    });

    it('keeps apart RNB whose walls overlap by less than 4 m', () => {
      const groups = regroupRnbIds([rnb('a', 0, 0, 10, 10), rnb('b', 10, 7, 20, 20)]);

      expect(normalize(groups)).toEqual([['a'], ['b']]);
    });

    it('keeps apart RNB touching only at a corner', () => {
      const groups = regroupRnbIds([rnb('a', 0, 0, 10, 10), rnb('b', 10, 10, 20, 20)]);

      expect(normalize(groups)).toEqual([['a'], ['b']]);
    });

    it('keeps apart parallel RNB separated by a 50 cm gap', () => {
      const groups = regroupRnbIds([rnb('a', 0, 0, 10, 10), rnb('b', 10.5, 0, 20, 10)]);

      expect(normalize(groups)).toEqual([['a'], ['b']]);
    });

    it('groups a chain through intermediate RNB and isolates the others', () => {
      const groups = regroupRnbIds([
        rnb('a', 0, 0, 10, 10),
        rnb('d', 100, 0, 110, 10),
        rnb('c', 20, 0, 30, 10),
        rnb('b', 10, 0, 20, 10),
      ]);

      expect(normalize(groups)).toEqual([['a', 'b', 'c'], ['d']]);
    });

    it('groups a 2x2 block of RNB', () => {
      const groups = regroupRnbIds([
        rnb('a', 0, 0, 10, 10),
        rnb('b', 10, 0, 20, 10),
        rnb('c', 0, 10, 10, 20),
        rnb('d', 10, 10, 20, 20),
      ]);

      expect(normalize(groups)).toEqual([['a', 'b', 'c', 'd']]);
    });

    it('does not depend on the input order', () => {
      const features = [
        rnb('a', 0, 0, 10, 10),
        rnb('b', 10, 0, 20, 10),
        rnb('c', 50, 0, 60, 10),
      ];

      expect(normalize(regroupRnbIds([features[2], features[0], features[1]]))).toEqual(
        normalize(regroupRnbIds(features)),
      );
    });

    it('groups the party walls of parcelle 92025000AC0244 in Colombes into 2 buildings', () => {
      const realRnb = (
        id: string,
        coordinates: Position[][][],
      ): Feature<MultiPolygon, RNBFeatureProperties> => ({
        type: 'Feature',
        geometry: { type: 'MultiPolygon', coordinates },
        properties: { id, parcelleId: '92025000AC0244' },
      });

      const groups = regroupRnbIds([
        realRnb('DBHGHJJ53E8D', [
          [
            [
              [2.250617757916157, 48.92449969015042],
              [2.25061861267828, 48.924440341314856],
              [2.250608641302433, 48.92437462962793],
              [2.250513080512929, 48.92437672986145],
              [2.250432478489471, 48.92438252081871],
              [2.250473010934819, 48.924600406362416],
              [2.250474517069805, 48.924609809935305],
              [2.250626618566116, 48.92461080595277],
              [2.250617757916157, 48.92449969015042],
            ],
          ],
        ]),
        realRnb('JHW8867R9238', [
          [
            [
              [2.250856451991845, 48.92460370355318],
              [2.250855126227402, 48.92460099734758],
              [2.250764534323245, 48.924447548960494],
              [2.250730302758098, 48.92445542866513],
              [2.25081145886727, 48.92460072433102],
              [2.250812784629435, 48.924603430537104],
              [2.250817931489642, 48.92461202439005],
              [2.2508556, 48.924612199999984],
              [2.250861663491276, 48.92461228766583],
              [2.250856451991845, 48.92460370355318],
            ],
          ],
        ]),
        realRnb('P1QV9WEC5VSX', [
          [
            [
              [2.250513080512929, 48.92437672986145],
              [2.250521410585876, 48.92436688960031],
              [2.250501252474144, 48.92434518017201],
              [2.250576758685178, 48.92431417673256],
              [2.25062374254759, 48.924368428930535],
              [2.250608641302433, 48.92437462962793],
              [2.250513080512929, 48.92437672986145],
            ],
          ],
        ]),
        realRnb('YPYGXR12BD8V', [
          [
            [
              [2.250617757916157, 48.92449969015042],
              [2.250743495562829, 48.92448698686154],
              [2.250808690814232, 48.924603404941024],
              [2.250816697179026, 48.924616045278654],
              [2.250628161474454, 48.924630154539834],
              [2.250617757916157, 48.92449969015042],
            ],
          ],
        ]),
      ]);

      expect(normalize(groups)).toEqual([
        ['DBHGHJJ53E8D', 'P1QV9WEC5VSX', 'YPYGXR12BD8V'],
        ['JHW8867R9238'],
      ]);
    });
  });
});
