import { Injectable } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { FeatureCollection } from 'geojson';
import { MAP_COLORS } from '../constants/map-colors';
import { LayerIds, SourceIds } from '../constants/layer-ids';

@Injectable()
export class MapLayerManagerService {
  private map!: maplibregl.Map;

  initialize(map: maplibregl.Map): void {
    this.map = map;
  }

  private readonly TOP_LAYERS = [
    LayerIds.RNB_IN_LOCALIZED_FILL,
    LayerIds.RNB_IN_LOCALIZED_LINE,
    LayerIds.SITE_LOCALIZED_LINE,
    LayerIds.SELECTED_PARCELLES_FILL,
    LayerIds.SELECTED_PARCELLES_LINE,
    LayerIds.RNB_IN_SELECTION_FILL,
    LayerIds.RNB_IN_SELECTION_LINE,
  ] as const;

  public ensureTopLayersOnTop(): void {
    for (const layerId of this.TOP_LAYERS) {
      if (this.map.getLayer(layerId)) {
        this.map.moveLayer(layerId);
      }
    }
  }

  private setLayerFilterIfExists(
    layerId: LayerIds,
    filter: maplibregl.FilterSpecification,
  ): void {
    if (this.map.getLayer(layerId)) {
      this.map.setFilter(layerId, filter);
    }
  }

  public updateSelectedParcelleStyle(parcelleId: string): void {
    const filter: maplibregl.FilterSpecification = ['==', 'idu', parcelleId];

    this.setLayerFilterIfExists(LayerIds.PARCELLE_FILL_SELECTED, filter);
    this.setLayerFilterIfExists(LayerIds.PARCELLE_LINE_SELECTED, filter);
    this.setLayerFilterIfExists(LayerIds.PARCELLE_LINE_SELECTED_INNER, filter);
  }

  public clearSelectedParcelleStyle(): void {
    const emptyFilter: maplibregl.FilterSpecification = ['==', 'idu', ''];

    this.setLayerFilterIfExists(LayerIds.PARCELLE_FILL_SELECTED, emptyFilter);
    this.setLayerFilterIfExists(LayerIds.PARCELLE_LINE_SELECTED, emptyFilter);
    this.setLayerFilterIfExists(LayerIds.PARCELLE_LINE_SELECTED_INNER, emptyFilter);
  }

  applyRnbHoverFilter(rnbIds: string[]): void {
    const filter: maplibregl.FilterSpecification =
      rnbIds.length > 0 ? ['in', 'rnb_id', ...rnbIds] : ['==', 'rnb_id', ''];
    this.map.setFilter(LayerIds.RNB_LINE_HOVER, filter);
  }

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

  public updateLocalizedSiteLayers(sitesSource: FeatureCollection): void {
    this.removeLocalizedSiteLayers();

    this.map.addSource(SourceIds.SITE_LOCALIZED, {
      type: 'geojson',
      data: sitesSource,
    });

    // Insert fill below RNB so buildings stay visible inside localized parcels (Figma).
    const beforeId = this.map.getLayer(LayerIds.RNB_FILL) ? LayerIds.RNB_FILL : undefined;

    this.map.addLayer(
      {
        id: LayerIds.SITE_LOCALIZED_FILL,
        type: 'fill',
        source: SourceIds.SITE_LOCALIZED,
        paint: {
          'fill-color': MAP_COLORS.LOCALIZED_PARCELLE.FILL,
          'fill-opacity': 1,
        },
      },
      beforeId,
    );

    this.map.addLayer({
      id: LayerIds.SITE_LOCALIZED_LINE,
      type: 'line',
      source: SourceIds.SITE_LOCALIZED,
      paint: {
        'line-color': MAP_COLORS.LOCALIZED_PARCELLE.LINE,
        'line-width': 2,
      },
    });

    this.ensureTopLayersOnTop();
  }

  public updateLocalizedRnbLayer(rnbs: FeatureCollection): void {
    const existingSource = this.map.getSource(SourceIds.RNB_IN_LOCALIZED) as
      | maplibregl.GeoJSONSource
      | undefined;

    if (existingSource) {
      existingSource.setData(rnbs);
      return;
    }

    this.map.addSource(SourceIds.RNB_IN_LOCALIZED, {
      type: 'geojson',
      data: rnbs,
    });

    this.map.addLayer({
      id: LayerIds.RNB_IN_LOCALIZED_FILL,
      type: 'fill',
      source: SourceIds.RNB_IN_LOCALIZED,
      paint: {
        'fill-color': MAP_COLORS.RNB_WITH_LOCALIZED_PARCELLES.FILL,
      },
    });

    this.map.addLayer({
      id: LayerIds.RNB_IN_LOCALIZED_LINE,
      type: 'line',
      source: SourceIds.RNB_IN_LOCALIZED,
      paint: {
        'line-color': MAP_COLORS.RNB_WITH_LOCALIZED_PARCELLES.LINE,
        'line-width': 1,
      },
    });

    this.ensureTopLayersOnTop();
  }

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

  private removeLayerIfExists(layerId: LayerIds): void {
    if (this.map.getLayer(layerId)) {
      this.map.removeLayer(layerId);
    }
  }

  private removeSourceIfExists(sourceId: SourceIds): void {
    if (this.map.getSource(sourceId)) {
      this.map.removeSource(sourceId);
    }
  }

  private removeSelectedRnbLayers(): void {
    this.removeLayerIfExists(LayerIds.RNB_IN_SELECTION_FILL);
    this.removeLayerIfExists(LayerIds.RNB_IN_SELECTION_LINE);
    this.removeSourceIfExists(SourceIds.RNB_IN_SELECTION);
  }

  private removeSelectedParcellesLayers(): void {
    this.removeLayerIfExists(LayerIds.SELECTED_PARCELLES_FILL);
    this.removeLayerIfExists(LayerIds.SELECTED_PARCELLES_LINE);
    this.removeSourceIfExists(SourceIds.SELECTED_PARCELLES);
  }

  private removeLocalizedSiteLayers(): void {
    this.removeLayerIfExists(LayerIds.SITE_LOCALIZED_FILL);
    this.removeLayerIfExists(LayerIds.SITE_LOCALIZED_LINE);
    this.removeSourceIfExists(SourceIds.SITE_LOCALIZED);
  }

  private removeLocalizedRnbLayers(): void {
    this.removeLayerIfExists(LayerIds.RNB_IN_LOCALIZED_FILL);
    this.removeLayerIfExists(LayerIds.RNB_IN_LOCALIZED_LINE);
    this.removeSourceIfExists(SourceIds.RNB_IN_LOCALIZED);
  }

  public updateClickedParcelleRnbLayer(rnbIds: string[]): void {
    if (rnbIds.length === 0) {
      this.clearClickedParcelleRnbFilter();
      return;
    }

    const filter = ['in', 'rnb_id', ...rnbIds] as maplibregl.FilterSpecification;

    if (this.map.getLayer(LayerIds.RNB_FILL_SELECTED)) {
      this.map.setFilter(LayerIds.RNB_FILL_SELECTED, filter);
    }
    if (this.map.getLayer(LayerIds.RNB_LINE_SELECTED)) {
      this.map.setFilter(LayerIds.RNB_LINE_SELECTED, filter);
    }
  }

  private clearClickedParcelleRnbFilter(): void {
    const emptyFilter: maplibregl.FilterSpecification = ['==', 'rnb_id', ''];

    this.setLayerFilterIfExists(LayerIds.RNB_FILL_SELECTED, emptyFilter);
    this.setLayerFilterIfExists(LayerIds.RNB_LINE_SELECTED, emptyFilter);
  }

  public removeClickedParcelleRnbLayer(): void {
    this.clearClickedParcelleRnbFilter();
  }

  public updateClickedParcelleLabel(parcelleFeature: FeatureCollection): void {
    if (parcelleFeature.features.length === 0) {
      this.removeClickedParcelleLabel();
      return;
    }

    const idu = parcelleFeature.features[0].properties?.['idu'];
    if (!idu) {
      return;
    }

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

  public removeClickedParcelleLabel(): void {
    if (this.map.getLayer(LayerIds.PARCELLE_LABEL)) {
      this.map.setPaintProperty(LayerIds.PARCELLE_LABEL, 'text-color', '#424242');
      this.map.setLayoutProperty(LayerIds.PARCELLE_LABEL, 'text-font', [
        'Source Sans Pro Regular',
      ]);
    }
  }
}
