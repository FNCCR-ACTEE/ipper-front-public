/**
 * Constantes de couleurs pour les différents layers de la carte
 */
export const MAP_COLORS = {
  TUP: {
    FILL: '#F3FAF8',
    LINE: '#2568cc',
  },
  SELECTED_PARCELLE: {
    FILL: 'rgb(183, 224, 212)',
    LINE: '#0F996E',
  },
  LOCALIZED_PARCELLE: {
    FILL: '#F3F7F7',
    LINE: '#626F84',
  },
  RNB_WITH_LOCALIZED_PARCELLES: {
    FILL: '#E3EDED',
    LINE: '#626F84',
  },
  RNB_WITH_SELECTED_PARCELLES: {
    FILL: '#7CC7B0',
    LINE: '#0F996E',
  },
  RNB_WITH_TUP: {
    FILL: '#D4E4F1',
    LINE: '#2567CB',
  },
  RNB_IN_TUP: {
    FILL: '#D4E4F1',
    LINE: '#2567CB',
  },
  RNB_DEFAULT: {
    FILL: '#E8E4DE',
    LINE: '#D1CDC7',
  },
  RNB_HOVER: {
    LINE: '#000000',
  },
  PARCELLE_HOVER: {
    FILL: '#000',
    LINE: '#000000',
  },
} as const;
