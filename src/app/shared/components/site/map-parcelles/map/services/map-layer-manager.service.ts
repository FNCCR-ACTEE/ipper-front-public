import { Injectable } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { FeatureCollection } from 'geojson';
import { MAP_COLORS } from '../constants/map-colors';
import { LayerIds, SourceIds } from '../constants/layer-ids';

/**
 * Service responsable de la gestion des layers de la carte
 */
@Injectable()
export class MapLayerManagerService {
  private map!: maplibregl.Map;

  /**
   * Initialise le service avec l'instance de la carte
   */
  initialize(map: maplibregl.Map): void {
    this.map = map;
  }

  /**
   * Liste des layers qui doivent toujours être au-dessus des autres
   * Ordre : du plus bas au plus haut
   */
  private readonly TOP_LAYERS = [
    LayerIds.SELECTED_PARCELLES_FILL,
    LayerIds.SELECTED_PARCELLES_LINE,
    LayerIds.RNB_IN_SELECTION_FILL,
    LayerIds.RNB_IN_SELECTION_LINE,
  ] as const;

  /**
   * Repositionne les layers prioritaires au-dessus de tous les autres
   */
  public ensureTopLayersOnTop(): void {
    // Pour chaque layer prioritaire (dans l'ordre)
    for (const layerId of this.TOP_LAYERS) {
      // Vérifier si le layer existe
      if (this.map.getLayer(layerId)) {
        // Déplacer le layer au-dessus en utilisant moveLayer
        this.map.moveLayer(layerId);
      }
    }
  }

  /**
   * Applique un filtre sur un layer si celui-ci existe
   */
  private setLayerFilterIfExists(
    layerId: LayerIds,
    filter: maplibregl.FilterSpecification,
  ): void {
    if (this.map.getLayer(layerId)) {
      this.map.setFilter(layerId, filter);
    }
  }

  /**
   * Met à jour le style de la parcelle sélectionnée
   */
  public updateSelectedParcelleStyle(parcelleId: string): void {
    const filter: maplibregl.FilterSpecification = ['==', 'idu', parcelleId];

    this.map.setFilter(LayerIds.PARCELLE_FILL_SELECTED, filter);
    this.map.setFilter(LayerIds.PARCELLE_LINE_SELECTED, filter);
    this.map.setFilter(LayerIds.PARCELLE_LINE_SELECTED_INNER, filter);
  }

  /**
   * Efface le style de la parcelle sélectionnée
   */
  public clearSelectedParcelleStyle(): void {
    const emptyFilter: maplibregl.FilterSpecification = ['==', 'idu', ''];

    this.setLayerFilterIfExists(LayerIds.PARCELLE_FILL_SELECTED, emptyFilter);
    this.setLayerFilterIfExists(LayerIds.PARCELLE_LINE_SELECTED, emptyFilter);
    this.setLayerFilterIfExists(LayerIds.PARCELLE_LINE_SELECTED_INNER, emptyFilter);
  }

  /**
   * Applique un filtre de hover sur les bâtiments RNB
   */
  applyRnbHoverFilter(rnbIds: string[]): void {
    const filter: maplibregl.FilterSpecification =
      rnbIds.length > 0 ? ['in', 'rnb_id', ...rnbIds] : ['==', 'rnb_id', ''];
    this.map.setFilter(LayerIds.RNB_LINE_HOVER, filter);
  }

  /**
   * Met à jour le layer des RNBs dans la sélection
   */
  public updateSelectedRnbLayer(rnbs: FeatureCollection): void {
    this.removeSelectedRnbLayers();

    this.map.addSource(SourceIds.RNB_IN_SELECTION, {
      type: 'geojson',
      data: rnbs,
    });

    this.map.addLayer({
      id: LayerIds.RNB_IN_SELECTION_FILL,
      type: 'fill',
      source: SourceIds.RNB_IN_SELECTION,
      paint: {
        'fill-color': MAP_COLORS.RNB_WITH_SELECTED_PARCELLES.FILL,
      },
    });

    this.map.addLayer({
      id: LayerIds.RNB_IN_SELECTION_LINE,
      type: 'line',
      source: SourceIds.RNB_IN_SELECTION,
      paint: {
        'line-color': MAP_COLORS.RNB_WITH_SELECTED_PARCELLES.LINE,
        'line-width': 1,
      },
    });

    this.ensureTopLayersOnTop();
  }

  /**
   * Met à jour les layers des parcelles ajoutées dans le formulaire
   */
  public updateSelectedParcellesLayers(selectedParcellesSource: FeatureCollection): void {
    this.removeSelectedParcellesLayers();

    this.map.addSource(SourceIds.SELECTED_PARCELLES, {
      type: 'geojson',
      data: selectedParcellesSource,
    });

    this.map.addLayer({
      id: LayerIds.SELECTED_PARCELLES_FILL,
      type: 'fill',
      source: SourceIds.SELECTED_PARCELLES,
      paint: {
        'fill-color': MAP_COLORS.SELECTED_PARCELLE.FILL,
        'fill-opacity': 1,
      },
    });

    this.map.addLayer({
      id: LayerIds.SELECTED_PARCELLES_LINE,
      type: 'line',
      source: SourceIds.SELECTED_PARCELLES,
      paint: {
        'line-color': MAP_COLORS.SELECTED_PARCELLE.LINE,
        'line-width': 3,
      },
    });

    this.ensureTopLayersOnTop();
  }

  /**
   * Supprime un layer si celui-ci existe
   */
  private removeLayerIfExists(layerId: LayerIds): void {
    if (this.map.getLayer(layerId)) {
      this.map.removeLayer(layerId);
    }
  }

  /**
   * Supprime une source si celle-ci existe
   */
  private removeSourceIfExists(sourceId: SourceIds): void {
    if (this.map.getSource(sourceId)) {
      this.map.removeSource(sourceId);
    }
  }

  /**
   * Supprime les layers RNB de parcelles dans le formulaire
   */
  private removeSelectedRnbLayers(): void {
    this.removeLayerIfExists(LayerIds.RNB_IN_SELECTION_FILL);
    this.removeLayerIfExists(LayerIds.RNB_IN_SELECTION_LINE);
    this.removeSourceIfExists(SourceIds.RNB_IN_SELECTION);
  }

  /**
   * Supprime les layers des parcelles dans le formulaire
   */
  private removeSelectedParcellesLayers(): void {
    this.removeLayerIfExists(LayerIds.SELECTED_PARCELLES_FILL);
    this.removeLayerIfExists(LayerIds.SELECTED_PARCELLES_LINE);
    this.removeSourceIfExists(SourceIds.SELECTED_PARCELLES);
  }

  /**
   * Met à jour le layer des RNBs de la parcelle cliquée
   */
  public updateClickedParcelleRnbLayer(rnbIds: string[]): void {
    if (rnbIds.length === 0) {
      this.clearClickedParcelleRnbFilter();
      return;
    }

    // Utilise les layers existants avec un filtre pour éviter le quadrillage
    const filter = ['in', 'rnb_id', ...rnbIds] as maplibregl.FilterSpecification;

    if (this.map.getLayer(LayerIds.RNB_FILL_SELECTED)) {
      this.map.setFilter(LayerIds.RNB_FILL_SELECTED, filter);
    }
    if (this.map.getLayer(LayerIds.RNB_LINE_SELECTED)) {
      this.map.setFilter(LayerIds.RNB_LINE_SELECTED, filter);
    }
  }

  /**
   * Efface les filtres des RNBs de la parcelle cliquée
   */
  private clearClickedParcelleRnbFilter(): void {
    const emptyFilter: maplibregl.FilterSpecification = ['==', 'rnb_id', ''];

    this.setLayerFilterIfExists(LayerIds.RNB_FILL_SELECTED, emptyFilter);
    this.setLayerFilterIfExists(LayerIds.RNB_LINE_SELECTED, emptyFilter);
  }

  /**
   * Met à jour la couleur du label de la parcelle cliquée
   */
  public updateClickedParcelleLabel(parcelleFeature: FeatureCollection): void {
    if (parcelleFeature.features.length === 0) {
      this.removeClickedParcelleLabel();
      return;
    }

    const idu = parcelleFeature.features[0].properties?.['idu'];
    if (!idu) {
      return;
    }

    // Applique un filtre et une couleur sur le layer PARCELLE_LABEL existant
    if (this.map.getLayer(LayerIds.PARCELLE_LABEL)) {
      this.map.setPaintProperty(LayerIds.PARCELLE_LABEL, 'text-color', [
        'case',
        ['==', ['get', 'idu'], idu],
        '#2567CB',
        '#424242',
      ]);

      this.map.setLayoutProperty(LayerIds.PARCELLE_LABEL, 'text-font', [
        'case',
        ['==', ['get', 'idu'], idu],
        ['literal', ['Source Sans Pro Bold']],
        ['literal', ['Source Sans Pro Regular']],
      ]);
    }
  }

  /**
   * Réinitialise la couleur du layer de label de la parcelle
   */
  public removeClickedParcelleLabel(): void {
    if (this.map.getLayer(LayerIds.PARCELLE_LABEL)) {
      this.map.setPaintProperty(LayerIds.PARCELLE_LABEL, 'text-color', '#424242');
      this.map.setLayoutProperty(LayerIds.PARCELLE_LABEL, 'text-font', [
        'Source Sans Pro Regular',
      ]);
    }
  }
}
