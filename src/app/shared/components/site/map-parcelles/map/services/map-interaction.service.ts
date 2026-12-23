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

  /**
   * Initialise le service avec l'instance de la carte
   */
  initialize(map: maplibregl.Map): void {
    this.map = map;
    // La carte est initialisée avec tous les contrôles activés par défaut
    this.mapControlsEnabled = true;
  }

  /**
   * Définit ou réinitialise les filtres de hover
   */
  private setHoverFilters(idu: string): void {
    this.map.setFilter(LayerIds.PARCELLE_LINE_HOVER, ['==', 'idu', idu]);
    this.map.setFilter(LayerIds.PARCELLE_FILL_HOVER, ['==', 'idu', idu]);
  }

  /**
   * Applique le style de hover sur une parcelle et ses RNBs
   */
  private applyHoverStyle(idu: string): void {
    this.map.getCanvas().style.cursor = 'pointer';
    this.setHoverFilters(idu);

    if (this.lastHoveredIdu !== idu) {
      this.lastHoveredIdu = idu;
      const rnbIds = this.featureExtractService.getRnbIdsForParcelle(idu);
      this.layerManagerService.applyRnbHoverFilter(rnbIds);
    }
  }

  /**
   * Supprime le style de hover
   */
  private removeHoverStyle(): void {
    this.map.getCanvas().style.cursor = '';
    this.setHoverFilters('');
    this.layerManagerService.applyRnbHoverFilter([]);
    this.lastHoveredIdu = null;
  }

  /**
   * Gère le survol d'une parcelle
   */
  private readonly mousemoveHandler = (e: maplibregl.MapLayerMouseEvent): void => {
    if (!e.features?.[0]) {
      return;
    }

    const idu = e.features[0].properties['idu'];
    if (idu) {
      this.applyHoverStyle(idu);
    }
  };

  /**
   * Gère la sortie du survol d'une parcelle
   */
  private readonly mouseleaveHandler = (): void => {
    this.removeHoverStyle();
  };

  /**
   * Gère le clic sur une parcelle
   */
  private readonly clickHandler = (e: maplibregl.MapLayerMouseEvent): void => {
    if (!this.onParcelleClickCallback || !e.features?.[0]) {
      return;
    }

    const idu = e.features[0].properties['idu'];
    if (idu) {
      this.onParcelleClickCallback(idu);
    }
  };

  /**
   * Initialise les événements de hover sur les parcelles
   */
  initHover(): void {
    if (!this.interactionsEnabled) {
      this.map.on('mousemove', LayerIds.PARCELLE_FILL, this.mousemoveHandler);
      this.map.on('mouseleave', LayerIds.PARCELLE_FILL, this.mouseleaveHandler);
    }
  }

  /**
   * Initialise le clic sur une parcelle
   */
  initClick(onParcelleClick: (idu: string) => void): void {
    this.onParcelleClickCallback = onParcelleClick;
    if (!this.interactionsEnabled) {
      this.map.on('click', LayerIds.PARCELLE_FILL, this.clickHandler);
      this.interactionsEnabled = true;
    }
  }

  /**
   * Nettoie les styles de hover sur les parcelles et bâtiments RNB
   */
  clearHoverStyles(): void {
    this.removeHoverStyle();
  }

  /**
   * Désactive toutes les interactions (click, mouseenter, mouseleave)
   */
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

  /**
   * Active toutes les interactions de la carte
   */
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

  /**
   * Désactive tous les contrôles de la carte
   */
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
