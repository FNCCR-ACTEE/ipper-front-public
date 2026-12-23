/**
 * Configuration générale de la carte
 */
export const MAP_CONFIG = {
  RNB_INTERSECTION_THRESHOLD: 0.25,
  RNB_MIN_ZOOM: 16,
  MAX_ZOOM: 18,
  PARCELLE_MARKER_CHARS: 4,
  DEFAULT_PADDING: { top: 50, bottom: 50, left: 300, right: 50 },
  FIT_BOUNDS_DURATION: 700,
  FIT_PARCELLES_PADDING: 60,
} as const;
