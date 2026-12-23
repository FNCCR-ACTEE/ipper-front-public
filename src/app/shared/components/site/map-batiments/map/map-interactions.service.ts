import { inject, Injectable, Signal, signal } from '@angular/core';
import { LayerKey } from '@domains/sites/site-creation.models';
import { MapBatimentsContext } from './map-batiments.context';

/**
 * Type pour les états de feature (hover ou select)
 */
type FeatureStateType = 'hover' | 'select';

/**
 * Interface pour gérer l'état d'une feature sur la carte
 */
interface FeatureState {
  featureId: string | null;
  sourceId: string | null;
}

/**
 * Interface pour stocker les event handlers d'un layer
 */
interface LayerEventHandlers {
  mousemove: (e: maplibregl.MapMouseEvent) => void;
  mouseenter: () => void;
  mouseleave: () => void;
  click: (e: maplibregl.MapMouseEvent) => void;
}

@Injectable()
export class DefinitionBatimentsMapInteractionService {
  private _context = inject(MapBatimentsContext);

  public hoveredState: FeatureState = { featureId: null, sourceId: null };
  public selectedState: FeatureState = { featureId: null, sourceId: null };
  public eventHandlers = new Map<string, LayerEventHandlers>();
  private _map!: maplibregl.Map;
  private _mapLoaded = signal<boolean>(false);
  private _buildingSources!: Signal<string[]>;
  private _dissociatedBuildingsSource!: Signal<string | undefined>;
  private _useMergedMap!: Signal<boolean>;

  /**
   * Initialise le service avec l'instance de la carte
   */
  public initialize(
    map: maplibregl.Map,
    batimentSources: Signal<string[]>,
    dissociatedBuildingsSource: Signal<string | undefined>,
    useMergedMap: Signal<boolean>,
  ): void {
    this._map = map;
    this._buildingSources = batimentSources;
    this._dissociatedBuildingsSource = dissociatedBuildingsSource;
    this._useMergedMap = useMergedMap;
    this._map.on('load', () => {
      this._mapLoaded.set(true);
    });
  }

  /**
   * Met à jour l'état d'une feature (hover ou select) de manière centralisée
   */
  public updateFeatureState(
    buildingId: string | null,
    stateType: FeatureStateType,
    state: FeatureState,
  ): void {
    if (!this._map) {
      return;
    }
    // Réinitialiser l'état précédent
    if (buildingId === null) {
      this.clearFeatureState(stateType, state);
      return;
    }
    // Trouver la source contenant le bâtiment
    const sourceId = this.findSourceForBuilding(buildingId);
    if (!sourceId) {
      return;
    }

    // Réinitialiser l'ancien état
    this.clearFeatureState(stateType, state);

    // Appliquer le nouvel état
    state.featureId = buildingId;
    state.sourceId = sourceId;
    this.setFeatureState(state, stateType, true);
  }

  /**
   * Trouve la source contenant un bâtiment spécifique
   */
  private findSourceForBuilding(buildingId: string): string | null {
    const buildingSources = this._buildingSources();
    const dissociatedBuildingsSource = this._dissociatedBuildingsSource();
    const useMerged = this._useMergedMap();

    // En mode fusionné, le sourceId est directement 'building-{index}'
    if (useMerged) {
      return buildingSources.includes(buildingId) ? buildingId : null;
    }

    // En mode normal, chercher dans les features
    const associatedBuilding =
      buildingSources.find((sourceId) => {
        const features = this._map.querySourceFeatures(sourceId);
        return features.some((f) => f.id === buildingId);
      }) ?? null;
    if (associatedBuilding) {
      return associatedBuilding;
    } else if (
      dissociatedBuildingsSource !== undefined &&
      dissociatedBuildingsSource.includes(buildingId)
    ) {
      return dissociatedBuildingsSource;
    }
    return null;
  }

  /**
   * Définit l'état d'une feature sur la carte
   */
  private setFeatureState(
    state: FeatureState,
    stateType: FeatureStateType,
    value: boolean,
  ): void {
    if (!state.featureId || !state.sourceId) {
      return;
    }

    this._map.setFeatureState(
      { source: state.sourceId, id: state.featureId },
      { [stateType]: value },
    );
  }

  /**
   * Réinitialise l'état d'une feature
   */
  public clearFeatureState(stateType: FeatureStateType, state: FeatureState): void {
    if (!state.featureId || !state.sourceId) {
      return;
    }

    this.setFeatureState(state, stateType, false);
    state.featureId = null;
    state.sourceId = null;
  }

  public removeAllFeatureState(): void {
    if (!this._mapLoaded()) {
      return;
    }

    this.clearFeatureState('hover', this.hoveredState);
    this.clearFeatureState('select', this.selectedState);
  }

  /**
   * Supprime la totalité des handlers
   */
  public removeAllHandlers(): void {
    if (!this._mapLoaded()) {
      return;
    }

    // Supprimer tous les événements enregistrés
    this.eventHandlers.forEach((handlers, layerId) => {
      if (this._map.getLayer(layerId)) {
        if (handlers.mousemove) {
          this._map.off('mousemove', layerId, handlers.mousemove);
        }
        if (handlers.mouseenter) {
          this._map.off('mouseenter', layerId, handlers.mouseenter);
        }
        if (handlers.mouseleave) {
          this._map.off('mouseleave', layerId, handlers.mouseleave);
        }
        if (handlers.click) {
          this._map.off('click', layerId, handlers.click);
        }
      } else {
        console.warn(
          '[MapInteractions] Layer',
          layerId,
          'does not exist, cannot remove handlers',
        );
      }
    });

    this.eventHandlers.clear();
  }

  /**
   * Configure les effets de survol pour un layer de bâtiment
   */
  public setupHoverEffects(sourceId: string): void {
    if (!this._mapLoaded()) {
      console.error('Cannot setup hover effects: map is not initialized');
      return;
    }

    const fillLayerId = `${sourceId}-fill`;

    // Créer les handlers et les stocker
    const mouseenterHandler = () => {
      if (this._map) {
        this._map.getCanvas().style.cursor = 'pointer';
      }
    };

    const mousemoveHandler = (e: maplibregl.MapMouseEvent) => {
      if (!this._map) {
        return;
      }

      // Utiliser queryRenderedFeatures pour obtenir toutes les features à l'emplacement du survol
      const features = this._map.queryRenderedFeatures(e.point, {
        layers: [fillLayerId],
      });

      if (!features || features.length === 0) {
        return;
      }

      const featureId = features[0].id;
      if (!featureId) {
        return;
      }

      const featureIdStr = String(featureId);

      // Ne faire quelque chose que si on survole une feature différente
      if (featureIdStr !== this.hoveredState.featureId) {
        this._context.hoveredRnb.set(null);
        this.clearFeatureState('hover', this.hoveredState);

        this.hoveredState.featureId = featureIdStr;
        this.hoveredState.sourceId = sourceId;

        this._context.hoveredRnb.set(featureIdStr);
        this.setFeatureState(this.hoveredState, 'hover', true);
      }
    };

    const mouseleaveHandler = () => {
      if (this._map) {
        this._map.getCanvas().style.cursor = '';
      }

      this.clearFeatureState('hover', this.hoveredState);
      this._context.hoveredRnb.set(null);
    };

    // Récupérer ou créer les handlers pour ce layer
    let handlers = this.eventHandlers.get(fillLayerId);
    if (!handlers) {
      handlers = {} as LayerEventHandlers;
      this.eventHandlers.set(fillLayerId, handlers);
    }

    handlers.mouseenter = mouseenterHandler;
    handlers.mousemove = mousemoveHandler;
    handlers.mouseleave = mouseleaveHandler;

    // Attacher les événements
    this._map.on('mouseenter', fillLayerId, mouseenterHandler);
    this._map.on('mousemove', fillLayerId, mousemoveHandler);
    this._map.on('mouseleave', fillLayerId, mouseleaveHandler);
  }

  /**
   * Configure les effets de click sur un bâtiment
   */
  public setupClickEffects(sourceId: string): void {
    if (!this._mapLoaded()) {
      console.error('Cannot setup click effects: map is not initialized');
      return;
    }

    const fillLayerId = `${sourceId}-fill`;

    const clickHandler = (e: maplibregl.MapMouseEvent) => {
      if (!this._mapLoaded()) {
        return;
      }

      // Utiliser queryRenderedFeatures pour obtenir toutes les features à l'emplacement du clic
      const features = this._map.queryRenderedFeatures(e.point, {
        layers: [fillLayerId],
      });

      if (!features || features.length === 0) {
        return;
      }

      const featureId = features[0].properties['id'];
      if (!featureId) {
        return;
      }

      const featureIdStr = String(featureId);

      // Si on clique sur une feature déjà sélectionnée, on la désélectionne
      if (
        featureIdStr === this.selectedState.featureId &&
        this.selectedState.sourceId === sourceId
      ) {
        this.clearFeatureState('select', this.selectedState);
        this._context.selectedBatiment.set(null);
        this._context.selectedRnb.set(null);
      } else {
        // Sinon, on désélectionne l'ancienne feature et on sélectionne la nouvelle
        this.clearFeatureState('select', this.selectedState);

        this.selectedState.featureId = featureIdStr;
        this.selectedState.sourceId = sourceId;

        const source: LayerKey = sourceId;
        this._context.selectedBatiment.set(source);
        this._context.selectedRnb.set(featureIdStr);

        this.setFeatureState(this.selectedState, 'select', true);

        // Désactiver le hover sur la feature sélectionnée
        this.setFeatureState(this.selectedState, 'hover', false);
      }
    };

    // Récupérer ou créer les handlers pour ce layer
    let handlers = this.eventHandlers.get(fillLayerId);
    if (!handlers) {
      handlers = {} as LayerEventHandlers;
      this.eventHandlers.set(fillLayerId, handlers);
    }

    handlers.click = clickHandler;

    // Attacher l'événement
    this._map.on('click', fillLayerId, clickHandler);
  }
}
