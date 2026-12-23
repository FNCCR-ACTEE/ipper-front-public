import { Injectable, OutputEmitterRef, Signal } from '@angular/core';
import { Feature, FeatureCollection, MultiPolygon } from 'geojson';
import { Parcelle, RNBFeatureProperties } from '@domains/sites/site-creation.models';

/**
 * Pont entre `MapParcellesComponent` et les services de carte qu'il fournit :
 * le composant y branche ses `input()`/`output()`, les services les lisent sans
 * dépendre du composant (évite un import circulaire).
 */
@Injectable()
export class MapParcellesContext {
  public siteShape!: Signal<FeatureCollection<MultiPolygon, { parcelleId: string }>>;
  public rnbFeatures!: Signal<Feature<MultiPolygon, RNBFeatureProperties>[]>;
  public pendingParcelles!: Signal<string[]>;
  public parcelleClicked!: OutputEmitterRef<void>;
  public parcellesResolved!: OutputEmitterRef<Parcelle[]>;
}
