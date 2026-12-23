import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl';
import type { CartoLayer } from '@domains/carto/carto.models';
import {
  SITE_COLOR,
  SITE_COLOR_HOVER,
  SITE_COLOR_SELECTED,
  SITE_LINE_WIDTH,
  SITE_PATTERN_HOVER_ID,
  SITE_PATTERN_ID,
  SITE_PATTERN_SELECTED_ID,
} from '@shared/components/map/map.constants';

export const CARTO_SOURCE_MAX_ZOOM = 16;

export const SITES_SOURCE = 'sites' satisfies CartoLayer;
export const BATIMENTS_SOURCE = 'batiments' satisfies CartoLayer;
export const PLAN_IGN_SOURCE = 'plan_ign';

export const SITES_EXTRUSION_MIN_ZOOM = 14;
export const BATIMENTS_MIN_ZOOM = 14;
export const CLUSTER_SWITCH_ZOOM = SITES_EXTRUSION_MIN_ZOOM;
export const CLUSTER_MAX_ZOOM = 14;
export const CLUSTER_RADIUS = 80;

export const TOP_LABEL_LAYER_ID = 'villes';
export const BATIMENTS_HIT_LAYER_ID = 'batiments-hit';
export const SITE_FILL_LAYER_ID = 'sites-fill';
export const SITE_LINE_LAYER_ID = 'sites-line';

const SITE_FILL_HOVER_LAYER_ID = 'sites-fill-hover';
const SITE_FILL_SELECTED_LAYER_ID = 'sites-fill-selected';

export const SITE_FILTERABLE_LAYER_IDS = [
  SITE_FILL_LAYER_ID,
  SITE_FILL_HOVER_LAYER_ID,
  SITE_FILL_SELECTED_LAYER_ID,
  SITE_LINE_LAYER_ID,
];

const isSelected: ExpressionSpecification = [
  'coalesce',
  ['feature-state', 'selected'],
  false,
];
const isHovered: ExpressionSpecification = [
  'coalesce',
  ['feature-state', 'hover'],
  false,
];
const isActive: ExpressionSpecification = ['any', isSelected, isHovered];

const siteFillLayerToggledByOpacity = (
  id: string,
  pattern: string,
  opaqueWhen: ExpressionSpecification,
): LayerSpecification => ({
  id,
  type: 'fill',
  source: SITES_SOURCE,
  'source-layer': SITES_SOURCE,
  minzoom: CLUSTER_SWITCH_ZOOM,
  paint: {
    'fill-pattern': pattern,
    'fill-opacity': ['case', opaqueWhen, 1, 0],
  },
});

const SITE_LAYERS: LayerSpecification[] = [
  siteFillLayerToggledByOpacity(SITE_FILL_LAYER_ID, SITE_PATTERN_ID, ['!', isActive]),
  siteFillLayerToggledByOpacity(SITE_FILL_HOVER_LAYER_ID, SITE_PATTERN_HOVER_ID, [
    'all',
    isHovered,
    ['!', isSelected],
  ]),
  siteFillLayerToggledByOpacity(
    SITE_FILL_SELECTED_LAYER_ID,
    SITE_PATTERN_SELECTED_ID,
    isSelected,
  ),
  {
    id: SITE_LINE_LAYER_ID,
    type: 'line',
    source: SITES_SOURCE,
    'source-layer': SITES_SOURCE,
    minzoom: CLUSTER_SWITCH_ZOOM,
    paint: {
      'line-color': [
        'case',
        isSelected,
        SITE_COLOR_SELECTED,
        isHovered,
        SITE_COLOR_HOVER,
        SITE_COLOR,
      ],
      'line-width': SITE_LINE_WIDTH,
    },
  },
];

const BATIMENTS_HIT_LAYER: LayerSpecification = {
  id: BATIMENTS_HIT_LAYER_ID,
  type: 'fill',
  source: BATIMENTS_SOURCE,
  'source-layer': BATIMENTS_SOURCE,
  minzoom: BATIMENTS_MIN_ZOOM,
  paint: { 'fill-opacity': 0 },
};

const PLAN_IGN_LAYERS: LayerSpecification[] = [
  {
    id: 'bckgrd',
    type: 'fill',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'fond_opaque',
    paint: { 'fill-color': '#f0f2f4' },
  },
  {
    id: 'hydro_surf',
    type: 'fill',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'hydro_surf',
    paint: { 'fill-color': '#cedee8' },
  },
  {
    id: 'ocs_vegetation',
    type: 'fill',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'ocs_vegetation_surf',
    paint: { 'fill-color': '#d5f7e4' },
  },
  {
    id: 'bati_zai_vert',
    type: 'fill',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'bati_zai',
    filter: ['==', 'nature', 'Espace public Vert'],
    paint: { 'fill-color': '#d5f7e4', 'fill-opacity': 0.7 },
  },
  {
    id: 'routier_route',
    type: 'line',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'routier_route',
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2, 24, 8],
    },
  },
  {
    id: 'routier_liaison_pont_int',
    type: 'line',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'routier_liaison',
    filter: ['in', 'symbo', 'PONT_PASSERELLE', 'PONT_LIN', 'PONT_MOBILE_LIN'],
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2, 24, 8],
    },
  },
  {
    id: 'limite_commune',
    type: 'line',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'limite_lin',
    minzoom: 9,
    paint: { 'line-color': '#9ab9e5', 'line-width': 2 },
  },
  {
    id: 'odonyme',
    type: 'symbol',
    source: PLAN_IGN_SOURCE,
    'source-layer': 'toponyme_routier_odonyme_lin',
    minzoom: 15,
    layout: {
      'symbol-placement': 'line',
      'text-field': ['get', 'nom_desabrege'],
      'text-size': 11,
      'text-anchor': 'center',
      'text-max-angle': 30,
      'text-font': ['Source Sans Pro Regular'],
    },
    paint: {
      'text-color': '#757B77',
      'text-halo-width': 2,
      'text-halo-color': '#FFFFFF',
    },
  },
];

const CITY_LABEL_LAYER: LayerSpecification = {
  id: TOP_LABEL_LAYER_ID,
  type: 'symbol',
  source: PLAN_IGN_SOURCE,
  'source-layer': 'toponyme_localite_ponc',
  filter: [
    'any',
    ['in', 'TYPO_A_', ['get', 'txt_typo']],
    ['in', 'BAT_COMMUNE', ['get', 'txt_typo']],
    ['in', 'commune ', ['get', 'txt_typo']],
  ],
  layout: {
    'text-field': ['get', 'texte'],
    'text-font': ['Source Sans Pro Regular'],
    'text-size': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 16],
    'text-transform': 'uppercase',
    'text-allow-overlap': false,
  },
  paint: {
    'text-color': '#202020',
    'text-halo-color': '#ffffff',
    'text-halo-width': 2,
  },
};

export const MAP_LAYERS: LayerSpecification[] = [
  ...PLAN_IGN_LAYERS,
  ...SITE_LAYERS,
  BATIMENTS_HIT_LAYER,
  CITY_LABEL_LAYER,
];
