import { ExtrusionLayer } from '@shared/components/map/extrusion-layer';
import {
  BATIMENTS_HIT_LAYER_ID,
  BATIMENTS_MIN_ZOOM,
  BATIMENTS_SOURCE,
} from './carto-layers.styles';

export const BATIMENTS_EXTRUSION_LAYER_ID = 'batiments-fills';

export function createBatimentsExtrusionLayer(): ExtrusionLayer {
  return new ExtrusionLayer({
    id: BATIMENTS_EXTRUSION_LAYER_ID,
    source: BATIMENTS_SOURCE,
    sourceLayer: BATIMENTS_SOURCE,
    hitLayerId: BATIMENTS_HIT_LAYER_ID,
    minZoom: BATIMENTS_MIN_ZOOM,
    interactive: true,
    sunIntensity: 2,
    sunAzimuth: 1,
    fillLightIntensity: 3,
    wallColor: '#f0f2f4',
    wireframeColor: '#3a485f',
    wireFrameThickness: 0.3,
    selectedColor: '#1453b8',
    wireFrameSelectedColor: '#003994',
    hoverColor: '#50658b',
    wireFrameHoverColor: '#242c38',
  });
}
