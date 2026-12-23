import type {
  MapOptions,
  StyleSpecification,
  VectorSourceSpecification,
} from 'maplibre-gl';
import type { CartoLayer } from '@domains/carto/carto.models';
import {
  BATIMENTS_SOURCE,
  CARTO_SOURCE_MAX_ZOOM,
  MAP_LAYERS,
  PLAN_IGN_SOURCE,
  SITES_SOURCE,
} from './carto-layers.styles';

const PLAN_IGN_TILES = 'https://data.geopf.fr/tms/1.0.0/PLAN.IGN/{z}/{x}/{y}.pbf';
const GLYPHS =
  'https://data.geopf.fr/annexes/ressources/vectorTiles/fonts/{fontstack}/{range}.pbf';

export const EXTRUSION_READY_CANVAS: MapOptions['canvasContextAttributes'] = {
  antialias: true,
  powerPreference: 'high-performance',
  contextType: 'webgl2',
};

function cartoTileSource(tileUrl: string): VectorSourceSpecification {
  return {
    type: 'vector',
    tiles: [tileUrl],
    maxzoom: CARTO_SOURCE_MAX_ZOOM,
    promoteId: 'id',
  };
}

export function buildSitesMapStyle(
  tileUrlFor: (layer: CartoLayer) => string,
): StyleSpecification {
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: {
      [PLAN_IGN_SOURCE]: { type: 'vector', tiles: [PLAN_IGN_TILES] },
      [SITES_SOURCE]: cartoTileSource(tileUrlFor(SITES_SOURCE)),
      [BATIMENTS_SOURCE]: cartoTileSource(tileUrlFor(BATIMENTS_SOURCE)),
    },
    layers: MAP_LAYERS,
  };
}
