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
  /** Au-delà de ce zoom, les marqueurs DOM de sites non localisés sont masqués. */
  UNLOCATED_MARKERS_SWITCH_ZOOM: 19,
  /** Zoom minimal pour afficher le nom du site sous le marqueur. */
  UNLOCATED_MARKER_LABEL_MIN_ZOOM: 15,
} as const;
