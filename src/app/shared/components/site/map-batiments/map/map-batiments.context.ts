import { Injectable, ModelSignal, Signal } from '@angular/core';
import { Feature, MultiPolygon } from 'geojson';
import { FeatureProperties, LayerKey } from '@domains/sites/site-creation.models';

/**
 * Pont entre `MapBatimentsComponent` et les services de carte qu'il fournit :
 * le composant y branche ses `input()`/`model()`, les services les lisent sans
 * dépendre du composant (évite un import circulaire).
 */
@Injectable()
export class MapBatimentsContext {
  public hoveredRnb!: ModelSignal<string | null>;
  public selectedRnb!: ModelSignal<string | null>;
  public selectedBatiment!: ModelSignal<LayerKey | null>;
  public buildingColors!: Signal<Map<string, string>>;
  public featureList!: Signal<Map<LayerKey, Feature<MultiPolygon, FeatureProperties>[]>>;
}
