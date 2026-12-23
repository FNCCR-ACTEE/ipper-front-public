/**
 * Identifiants des layers de la carte
 */
export enum LayerIds {
  SELECTED_PARCELLES_FILL = 'selectedParcellesFill',
  SELECTED_PARCELLES_LINE = 'selectedParcellesLine',
  RNB_FILL = 'rnbBatimentsFill',
  RNB_LINE = 'rnbBatimentsLine',
  RNB_IN_SELECTION_LINE = 'rnbInSelectionLine',
  RNB_IN_SELECTION_FILL = 'rnbInSelectionFill',
  RNB_FILL_SELECTED = 'rnbBatimentsFillSelected',
  RNB_LINE_SELECTED = 'rnbBatimentsLineSelected',
  RNB_LINE_HOVER = 'rnbBatimentsLineHover',
  PARCELLE_FILL = 'parcelle_fill',
  PARCELLE_LINE = 'parcelle_line',
  PARCELLE_FILL_HOVER = 'parcelle_fill_hover',
  PARCELLE_LINE_HOVER = 'parcelle_line_hover',
  PARCELLE_FILL_SELECTED = 'parcelle_fill_selected',
  PARCELLE_LINE_SELECTED = 'parcelle_line_selected',
  PARCELLE_LINE_SELECTED_INNER = 'parcelle_line_selected-inner',
  PARCELLE_CLICKED_LABEL = 'parcelle_clicked_label',
  PARCELLE_LABEL = 'parcelle_label',
}

export enum SourceIds {
  RNB_IN_SELECTION = 'rnbInSelection',
  SELECTED_PARCELLES = 'selectedParcelles',
  PARCELLE_CLICKED = 'parcelleClicked',
  PCI = 'pci',
  RNB = 'rnb',
}

export enum SourceLayerIds {
  PARCELLE = 'parcelle',
  RNB_DEFAULT = 'default',
}
