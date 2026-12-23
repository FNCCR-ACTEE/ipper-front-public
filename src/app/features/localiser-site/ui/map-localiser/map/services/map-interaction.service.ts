import { Injectable, inject } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { FeatureExtractService } from './feature-extract.service';
import { LayerIds } from '../constants/layer-ids';
import { MapLayerManagerService } from './map-layer-manager.service';

@Injectable()
export class MapInteractionService {
  private readonly featureExtractService = inject(FeatureExtractService);
  private readonly layerManagerService = inject(MapLayerManagerService);
  private map!: maplibregl.Map;

  private lastHoveredIdu: string | null = null;
  private onParcelleClickCallback: ((idu: string) => void) | null = null;
  private interactionsEnabled = false;
  private mapControlsEnabled = true; // Par défaut MapLibre active les contrôles

  initialize(map: maplibregl.Map): void {
    this.map = map;
    // La carte est initialisée avec tous les contrôles activés par défaut
    this.mapControlsEnabled = true;
  }

  private setHoverFilters(idu: string): void {
    this.map.setFilter(LayerIds.PARCELLE_LINE_HOVER, ['==', 'idu', idu]);
    this.map.setFilter(LayerIds.PARCELLE_FILL_HOVER, ['==', 'idu', idu]);
  }

  private applyHoverStyle(idu: string): void {
    this.map.getCanvas().style.cursor = 'pointer';
    this.setHoverFilters(idu);

    if (this.lastHoveredIdu !== idu) {
      this.lastHoveredIdu = idu;
      const rnbIds = this.featureExtractService.getRnbIdsForParcelle(idu);
      this.layerManagerService.applyRnbHoverFilter(rnbIds);
    }
  }

  private removeHoverStyle(): void {
    this.map.getCanvas().style.cursor = '';
    this.setHoverFilters('');
    this.layerManagerService.applyRnbHoverFilter([]);
    this.lastHoveredIdu = null;
  }

  private readonly mousemoveHandler = (e: maplibregl.MapLayerMouseEvent): void => {
    if (!e.features?.[0]) {
      return;
    }

    const idu = e.features[0].properties['idu'];
    if (idu) {
      this.applyHoverStyle(idu);
    }
  };

  private readonly mouseleaveHandler = (): void => {
    this.removeHoverStyle();
  };

  private readonly clickHandler = (e: maplibregl.MapLayerMouseEvent): void => {
    if (!this.onParcelleClickCallback || !e.features?.[0]) {
      return;
    }

    const idu = e.features[0].properties['idu'];
    if (idu) {
      this.onParcelleClickCallback(idu);
    }
  };

  initHover(): void {
    if (!this.interactionsEnabled) {
      this.map.on('mousemove', LayerIds.PARCELLE_FILL, this.mousemoveHandler);
      this.map.on('mouseleave', LayerIds.PARCELLE_FILL, this.mouseleaveHandler);
    }
  }

  initClick(onParcelleClick: (idu: string) => void): void {
    this.onParcelleClickCallback = onParcelleClick;
    if (!this.interactionsEnabled) {
      this.map.on('click', LayerIds.PARCELLE_FILL, this.clickHandler);
      this.interactionsEnabled = true;
    }
  }

  clearHoverStyles(): void {
    this.removeHoverStyle();
  }

  disableInteractions(): void {
    if (this.interactionsEnabled) {
      this.map.off('mousemove', LayerIds.PARCELLE_FILL, this.mousemoveHandler);
      this.map.off('mouseleave', LayerIds.PARCELLE_FILL, this.mouseleaveHandler);
      this.map.off('click', LayerIds.PARCELLE_FILL, this.clickHandler);

      this.clearHoverStyles();

      this.onParcelleClickCallback = null;
      this.interactionsEnabled = false;
    }
  }

  enableMapControls(): void {
    if (!this.mapControlsEnabled) {
      this.map.scrollZoom.enable();
      this.map.boxZoom.enable();
      this.map.dragPan.enable();
      this.map.keyboard.enable();
      this.map.doubleClickZoom.enable();
      this.map.touchZoomRotate.enable();
      this.mapControlsEnabled = true;
    }
  }

  disableMapControls(): void {
    if (this.mapControlsEnabled) {
      this.map.scrollZoom.disable();
      this.map.boxZoom.disable();
      this.map.dragPan.disable();
      this.map.keyboard.disable();
      this.map.doubleClickZoom.disable();
      this.map.touchZoomRotate.disable();
      this.mapControlsEnabled = false;
    }
  }
}
