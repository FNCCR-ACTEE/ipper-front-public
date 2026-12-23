import maplibregl from 'maplibre-gl';

/**
 * Apparence des emprises de site, partagée par toutes les cartes (composant
 * `ipper-map` en GeoJSON et carte carto en tuiles vectorielles) : motif pointillé
 * pour le remplissage, contour plein, bleu à la sélection.
 */
export const SITE_PATTERN_ID = 'site-pattern';
export const SITE_PATTERN_HOVER_ID = 'site-pattern-hover';
export const SITE_PATTERN_SELECTED_ID = 'site-pattern-selected';

// Contours.
export const SITE_COLOR = '#97b3dd';
export const SITE_COLOR_HOVER = '#50658b';
export const SITE_COLOR_SELECTED = '#2567cb';
export const SITE_LINE_WIDTH = 2;

/**
 * Motif pointillé, en trois intensités de bleu. La sélection reprend le bleu du
 * contour éclairci de 10% : assez proche pour se lire comme la même couleur,
 * assez distinct pour que le contour ressorte encore sur le remplissage. Le
 * survol est à mi-chemin entre l'état de base et la sélection.
 *
 * Dans chaque état le fond est le point éclairci de 55% vers le blanc, rapport
 * hérité du motif d'origine : le pointillé garde le même contraste partout.
 */
export const SITE_PATTERN_DOT = '#90b6ee';
export const SITE_PATTERN_DOT_HOVER = '#50658b';
export const SITE_PATTERN_DOT_SELECTED = '#2567cb';
export const SITE_PATTERN_BACKGROUND = '#d6e7ff';
export const SITE_PATTERN_BACKGROUND_HOVER = '#c2d0e0';
export const SITE_PATTERN_BACKGROUND_SELECTED = '#92b1e2';

export interface MapPatternColorConfiguration {
  id: string;
  dotColor: string;
  backgroundColor: string;
}

/**
 * Les trois motifs sont enregistrés sur toutes les cartes. `ipper-map` n'expose
 * pas d'état survolé sur les emprises et laisse donc le sien inutilisé, mais une
 * seule liste évite que les deux cartes divergent.
 */
export const DEFAULT_SITE_PATTERNS: readonly MapPatternColorConfiguration[] = [
  {
    id: SITE_PATTERN_ID,
    dotColor: SITE_PATTERN_DOT,
    backgroundColor: SITE_PATTERN_BACKGROUND,
  },
  {
    id: SITE_PATTERN_HOVER_ID,
    dotColor: SITE_PATTERN_DOT_HOVER,
    backgroundColor: SITE_PATTERN_BACKGROUND_HOVER,
  },
  {
    id: SITE_PATTERN_SELECTED_ID,
    dotColor: SITE_PATTERN_DOT_SELECTED,
    backgroundColor: SITE_PATTERN_BACKGROUND_SELECTED,
  },
];

export const SITE_BASE_LINE_STYLE: maplibregl.LayerSpecification = {
  id: 'sites-line',
  type: 'line',
  source: 'sites',
  paint: {
    'line-color': [
      'case',
      ['==', ['get', 'selected'], true],
      SITE_COLOR_SELECTED,
      SITE_COLOR,
    ],
    'line-width': SITE_LINE_WIDTH,
  },
};

export const SITE_BASE_FILL_STYLE: maplibregl.LayerSpecification = {
  id: 'sites-fills',
  type: 'fill',
  source: 'sites',
  paint: {
    'fill-pattern': [
      'case',
      ['==', ['get', 'selected'], true],
      SITE_PATTERN_SELECTED_ID,
      SITE_PATTERN_ID,
    ],
  },
};
