import { bbox, feature, featureCollection } from '@turf/turf';
import type { MultiPolygon, Polygon } from 'geojson';
import type { LngLatBoundsLike, Map as MapLibreMap } from 'maplibre-gl';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { sortByTypeEnergie } from '@domains/pdls/pdls.utils';
import { Site } from '@domains/sites/sites.models';
import {
  MapScale,
  MiniFicheAdresse,
  MiniFicheEnergie,
  ScreenRect,
  ScreenSize,
} from './sites-map.model';

const METERS_PER_DEGREE_LAT = 111_320;
const MIN_COS_LAT = 0.01;
const SCALE_MAX_WIDTH_PX = 100;
const ROUND_SCALE_STEPS = [5, 3, 2, 1];

export function roundScale(meters: number): number {
  const pow10 = Math.pow(10, Math.floor(Math.log10(meters)));
  const normalized = meters / pow10;
  const step = ROUND_SCALE_STEPS.find((candidate) => normalized >= candidate) ?? 1;
  return pow10 * step;
}

export function computeMapScale(map: MapLibreMap): MapScale | null {
  const middleY = map.getContainer().clientHeight / 2;
  const widestMeters = map
    .unproject([0, middleY])
    .distanceTo(map.unproject([SCALE_MAX_WIDTH_PX, middleY]));

  if (!widestMeters || !Number.isFinite(widestMeters)) {
    return null;
  }

  const meters = roundScale(widestMeters);
  return {
    widthPx: Math.round(SCALE_MAX_WIDTH_PX * (meters / widestMeters)),
    label: meters >= 1000 ? `${meters / 1000} km` : `${meters} m`,
  };
}

export function boundsWithMarginMeters(
  geometry: Polygon | MultiPolygon | null | undefined,
  marginMeters: number,
): LngLatBoundsLike | null {
  if (!geometry?.coordinates.length) {
    return null;
  }

  const [minLng, minLat, maxLng, maxLat] = bbox(geometry);
  if (![minLng, minLat, maxLng, maxLat].every((value) => Number.isFinite(value))) {
    return null;
  }

  const latMargin = marginMeters / METERS_PER_DEGREE_LAT;
  const polewardLat = Math.max(Math.abs(minLat), Math.abs(maxLat));
  const lngMargin =
    marginMeters /
    (METERS_PER_DEGREE_LAT *
      Math.max(Math.cos((polewardLat * Math.PI) / 180), MIN_COS_LAT));

  return [
    [minLng - lngMargin, minLat - latMargin],
    [maxLng + lngMargin, maxLat + latMargin],
  ];
}

export function screenRectOf(
  map: Pick<MapLibreMap, 'project'>,
  geometry: Polygon | MultiPolygon | null | undefined,
): ScreenRect | null {
  if (!geometry?.coordinates.length) {
    return null;
  }
  const [minLng, minLat, maxLng, maxLat] = bbox(geometry);
  if (![minLng, minLat, maxLng, maxLat].every((value) => Number.isFinite(value))) {
    return null;
  }
  const corners = [
    map.project([minLng, minLat]),
    map.project([minLng, maxLat]),
    map.project([maxLng, minLat]),
    map.project([maxLng, maxLat]),
  ];
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

const MINI_FICHE_GAP_PX = 16;
const MINI_FICHE_EDGE_PX = 16;

export interface MiniFichePosition {
  x: number;
  y: number;
}

export function computeMiniFichePosition(
  anchor: ScreenRect,
  card: ScreenSize,
  viewport: ScreenSize,
): MiniFichePosition {
  const maxX = Math.max(
    MINI_FICHE_EDGE_PX,
    viewport.width - MINI_FICHE_EDGE_PX - card.width,
  );
  const maxY = Math.max(
    MINI_FICHE_EDGE_PX,
    viewport.height - MINI_FICHE_EDGE_PX - card.height,
  );
  const centeredY = clamp(
    (anchor.top + anchor.bottom) / 2 - card.height / 2,
    MINI_FICHE_EDGE_PX,
    maxY,
  );

  const right = anchor.right + MINI_FICHE_GAP_PX;
  if (right <= maxX) {
    return { x: right, y: centeredY };
  }
  const left = anchor.left - MINI_FICHE_GAP_PX - card.width;
  if (left >= MINI_FICHE_EDGE_PX) {
    return { x: left, y: centeredY };
  }

  const centerX = (anchor.left + anchor.right) / 2;
  const x = clamp(centerX - card.width / 2, MINI_FICHE_EDGE_PX, maxX);
  const above = anchor.top - MINI_FICHE_GAP_PX - card.height;
  if (above >= MINI_FICHE_EDGE_PX) {
    return { x, y: above };
  }
  const below = anchor.bottom + MINI_FICHE_GAP_PX;
  if (below <= maxY) {
    return { x, y: below };
  }
  return { x: clamp(right, MINI_FICHE_EDGE_PX, maxX), y: centeredY };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function sitesBounds(sites: Site[]): LngLatBoundsLike | null {
  const localized = sites.filter((site) => !site.estNonLocalise && !!site.emprise);
  if (!localized.length) {
    return null;
  }
  return bbox(
    featureCollection(localized.map((site) => feature(site.emprise))),
  ) as LngLatBoundsLike;
}

export function miniFicheAdresse(site: Site): MiniFicheAdresse | null {
  if (site.adressePrincipale) {
    return {
      rue: AdressesUtils.formatRue(site.adressePrincipale),
      commune: `${site.adressePrincipale.codePostal} ${site.adressePrincipale.nomCommune}`,
      estManuelle: false,
    };
  }
  const manuelle = site.adresseManuelle?.trim();
  return manuelle ? { rue: manuelle, commune: null, estManuelle: true } : null;
}

export function miniFicheEnergies(
  site: Site,
  pdlById: Record<string, PointDeLivraison | undefined>,
  typeEnergies: TypeEnergie[],
): MiniFicheEnergie[] {
  const codes = new Set(
    site.pdls.flatMap(({ id }) => {
      const code = pdlById[id]?.typeEnergie;
      return code ? [code] : [];
    }),
  );
  return [...codes].sort(sortByTypeEnergie).flatMap((code) => {
    const type = typeEnergies.find((typeEnergie) => typeEnergie.code === code);
    return type ? [{ code, label: type.label, iconName: type.iconName }] : [];
  });
}
