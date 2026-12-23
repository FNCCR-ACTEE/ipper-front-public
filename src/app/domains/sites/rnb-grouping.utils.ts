import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import { captureException } from '@sentry/angular';
import { RNBFeatureProperties } from '@domains/sites/site-creation.models';

// Règle partagée avec le back (ipper-back app/services/site_preparation.py) :
// deux RNB forment un même bâtiment quand leurs emprises partagent un mur d'au moins 4 m.
const MIN_SHARED_EDGE_M = 4;
const MAX_PERPENDICULAR_DISTANCE_M = 0.1;
const COLINEAR_BEARING_TOLERANCE_DEG = 1;

const EARTH_RADIUS_M = 6371008.8;
const METERS_PER_DEGREE = (EARTH_RADIUS_M * Math.PI) / 180;

type PlanarPoint = readonly [number, number];

export function regroupRnbIds(
  features: Feature<MultiPolygon, RNBFeatureProperties>[],
): string[][] {
  const ids = features.map((feature) => feature.properties.id);
  const adjacency = new Map<string, Set<string>>(ids.map((id) => [id, new Set()]));

  for (let i = 0; i < features.length; i++) {
    for (let j = i + 1; j < features.length; j++) {
      if (areContiguous(features[i].geometry, features[j].geometry)) {
        adjacency.get(ids[i])?.add(ids[j]);
        adjacency.get(ids[j])?.add(ids[i]);
      }
    }
  }

  const visited = new Set<string>();
  const groups: string[][] = [];
  for (const id of ids) {
    if (visited.has(id)) continue;
    const group: string[] = [];
    const stack = [id];
    let current: string | undefined;
    while ((current = stack.pop()) !== undefined) {
      if (visited.has(current)) continue;
      visited.add(current);
      group.push(current);
      adjacency.get(current)?.forEach((neighbor) => {
        if (!visited.has(neighbor)) stack.push(neighbor);
      });
    }
    groups.push(group);
  }
  return groups;
}

export function areContiguous(
  geometryA: Polygon | MultiPolygon,
  geometryB: Polygon | MultiPolygon,
): boolean {
  try {
    const ringA = firstRing(geometryA);
    const ringB = firstRing(geometryB);
    if (!ringA || !ringB) return false;

    for (let i = 0; i < ringA.length - 1; i++) {
      for (let j = 0; j < ringB.length - 1; j++) {
        const shared = sharedSegmentLength(
          ringA[i],
          ringA[i + 1],
          ringB[j],
          ringB[j + 1],
        );
        if (shared >= MIN_SHARED_EDGE_M) return true;
      }
    }
    return false;
  } catch (error) {
    captureException(error, {
      tags: { feature: 'regroup-buildings', operation: 'contiguity-check' },
      level: 'error',
    });
    return false;
  }
}

export function sharedSegmentLength(
  a1: Position,
  a2: Position,
  b1: Position,
  b2: Position,
): number {
  const toPlane = localPlaneProjection(a1);
  const [pa1, pa2, pb1, pb2] = [a1, a2, b1, b2].map(toPlane);

  const lengthA = Math.hypot(pa2[0] - pa1[0], pa2[1] - pa1[1]);
  if (lengthA === 0) return 0;

  const bearingDiff = Math.abs(
    ((((planarBearing(pa1, pa2) - planarBearing(pb1, pb2) + 180) % 360) + 360) % 360) -
      180,
  );
  if (
    bearingDiff >= COLINEAR_BEARING_TOLERANCE_DEG &&
    bearingDiff <= 180 - COLINEAR_BEARING_TOLERANCE_DEG
  ) {
    return 0;
  }

  const ux = (pa2[0] - pa1[0]) / lengthA;
  const uy = (pa2[1] - pa1[1]) / lengthA;
  const perpendicularDistance = (p: PlanarPoint): number =>
    Math.abs((p[0] - pa1[0]) * uy - (p[1] - pa1[1]) * ux);
  const projection = (p: PlanarPoint): number =>
    (p[0] - pa1[0]) * ux + (p[1] - pa1[1]) * uy;

  if (
    perpendicularDistance(pb1) > MAX_PERPENDICULAR_DISTANCE_M ||
    perpendicularDistance(pb2) > MAX_PERPENDICULAR_DISTANCE_M
  ) {
    return 0;
  }

  const [minA, maxA] = sortPair(projection(pa1), projection(pa2));
  const [minB, maxB] = sortPair(projection(pb1), projection(pb2));
  return Math.max(0, Math.min(maxA, maxB) - Math.max(minA, minB));
}

function firstRing(geometry: Polygon | MultiPolygon): Position[] | null {
  if (geometry.type === 'Polygon') return geometry.coordinates[0] ?? null;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates[0]?.[0] ?? null;
  return null;
}

function localPlaneProjection(origin: Position): (p: Position) => PlanarPoint {
  const [lon0, lat0] = origin;
  const lonScale = Math.cos((lat0 * Math.PI) / 180) * METERS_PER_DEGREE;
  return ([lon, lat]) => [(lon - lon0) * lonScale, (lat - lat0) * METERS_PER_DEGREE];
}

function planarBearing(from: PlanarPoint, to: PlanarPoint): number {
  return (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI;
}

function sortPair(a: number, b: number): [number, number] {
  return a <= b ? [a, b] : [b, a];
}
