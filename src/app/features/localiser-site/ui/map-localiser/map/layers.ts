import { LayerSpecification } from 'maplibre-gl';
import { MAP_COLORS } from './constants/map-colors';
import { LayerIds, SourceIds, SourceLayerIds } from './constants/layer-ids';

const basePlanIgnLayers: LayerSpecification[] = [
  {
    id: 'bckgrd',
    type: 'fill',
    source: 'plan_ign',
    'source-layer': 'fond_opaque',
    paint: { 'fill-color': '#e8e8e8' },
  },
  {
    id: 'hydro_surf',
    type: 'fill',
    source: 'plan_ign',
    'source-layer': 'hydro_surf',
    paint: { 'fill-color': '#cedee8' },
  },
  {
    id: 'ocs_vegetation',
    type: 'fill',
    source: 'plan_ign',
    'source-layer': 'ocs_vegetation_surf',
    paint: { 'fill-color': '#d5f7e4' },
  },
  {
    id: 'bati_zai_vert',
    type: 'fill',
    source: 'plan_ign',
    'source-layer': 'bati_zai',
    filter: ['==', 'nature', 'Espace public Vert'],
    paint: { 'fill-color': '#d5f7e4', 'fill-opacity': 0.7 },
  },
  {
    id: 'routier_route',
    type: 'line',
    source: 'plan_ign',
    'source-layer': 'routier_route',
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2, 24, 8],
    },
  },
  {
    id: 'routier_liaison_pont_int',
    type: 'line',
    source: 'plan_ign',
    'source-layer': 'routier_liaison',
    filter: ['in', 'symbo', 'PONT_PASSERELLE', 'PONT_LIN', 'PONT_MOBILE_LIN'],
    paint: {
      'line-color': '#FFFFFF',
      'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2, 24, 8],
    },
  },
  {
    id: 'odonyme',
    type: 'symbol',
    source: 'plan_ign',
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

export const parcelleOverlayLayers: LayerSpecification[] = [
  {
    id: LayerIds.RNB_FILL,
    type: 'fill',
    source: SourceIds.RNB,
    'source-layer': SourceLayerIds.RNB_DEFAULT,
    minzoom: 16,
    paint: {
      'fill-color': MAP_COLORS.RNB_DEFAULT.FILL,
      'fill-opacity': 1,
    },
  },
  {
    id: LayerIds.RNB_LINE,
    type: 'line',
    source: SourceIds.RNB,
    'source-layer': SourceLayerIds.RNB_DEFAULT,
    minzoom: 16,
    paint: {
      'line-color': MAP_COLORS.RNB_DEFAULT.LINE,
      'line-width': 1,
    },
  },
  {
    id: LayerIds.RNB_LINE_HOVER,
    type: 'line',
    source: SourceIds.RNB,
    'source-layer': SourceLayerIds.RNB_DEFAULT,
    minzoom: 16,
    filter: ['==', 'rnb_id', ''],
    paint: {
      'line-color': MAP_COLORS.RNB_HOVER.LINE,
      'line-width': 1,
    },
  },
  {
    id: LayerIds.PARCELLE_FILL,
    type: 'fill',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    paint: {
      'fill-color': '#FFFFFF',
      'fill-opacity': 0,
    },
  },
  {
    id: LayerIds.PARCELLE_LINE,
    type: 'line',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    paint: {
      'line-color': MAP_COLORS.RNB_IN_TUP.LINE,
      'line-width': 1,
    },
  },
  {
    id: LayerIds.PARCELLE_LINE_SELECTED,
    type: 'line',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    filter: ['==', 'idu', ''],
    paint: {
      'line-color': MAP_COLORS.TUP.LINE,
      'line-width': 3,
    },
  },
  {
    id: LayerIds.PARCELLE_FILL_SELECTED,
    type: 'fill',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    filter: ['==', 'idu', ''],
    paint: {
      'fill-color': MAP_COLORS.TUP.FILL,
      'fill-opacity': 1,
    },
  },
  {
    id: LayerIds.PARCELLE_LINE_SELECTED_INNER,
    type: 'line',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    filter: ['==', 'idu', ''],
    paint: {
      'line-color': MAP_COLORS.TUP.LINE,
      'line-width': 1,
    },
  },
  {
    id: LayerIds.RNB_FILL_SELECTED,
    type: 'fill',
    source: SourceIds.RNB,
    'source-layer': SourceLayerIds.RNB_DEFAULT,
    minzoom: 16,
    filter: ['==', 'rnb_id', ''],
    paint: {
      'fill-color': MAP_COLORS.RNB_WITH_TUP.FILL,
      'fill-opacity': 1,
    },
  },
  {
    id: LayerIds.RNB_LINE_SELECTED,
    type: 'line',
    source: SourceIds.RNB,
    'source-layer': SourceLayerIds.RNB_DEFAULT,
    minzoom: 16,
    filter: ['==', 'rnb_id', ''],
    paint: {
      'line-color': MAP_COLORS.RNB_WITH_TUP.LINE,
      'line-width': 1,
    },
  },
  {
    id: LayerIds.PARCELLE_LABEL,
    type: 'symbol',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 17,
    layout: {
      'text-field': ['slice', ['get', 'idu'], -4],
      'text-size': 12,
      'text-font': ['Source Sans Pro Regular'],
      'text-anchor': 'center',
    },
    paint: {
      'text-color': '#424242',
      'text-halo-width': 1.5,
      'text-halo-color': '#FFFFFF',
    },
  },
  {
    id: LayerIds.PARCELLE_FILL_HOVER,
    type: 'fill',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    filter: ['==', 'idu', ''],
    paint: {
      'fill-color': MAP_COLORS.PARCELLE_HOVER.FILL,
      'fill-opacity': 0.15,
    },
  },
  {
    id: LayerIds.PARCELLE_LINE_HOVER,
    type: 'line',
    source: SourceIds.PCI,
    'source-layer': SourceLayerIds.PARCELLE,
    minzoom: 15,
    filter: ['==', 'idu', ''],
    paint: {
      'line-color': MAP_COLORS.PARCELLE_HOVER.LINE,
      'line-width': 2,
    },
  },
];

export const parcellesLayers: LayerSpecification[] = [
  ...basePlanIgnLayers,
  ...parcelleOverlayLayers,
];
