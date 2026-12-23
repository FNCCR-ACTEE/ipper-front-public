import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { Feature, FeatureCollection, MultiPolygon } from 'geojson';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { AdressePipe } from '@shared/pipes/adresse.pipe';
import {
  AdresseBan,
  FeatureProperties,
  LayerKey,
} from '@domains/sites/site-creation.models';
import { DefinitionBatimentsMap } from './map-batiments.map';
import { DefinitionBatimentsMapInteractionService } from './map/map-interactions.service';
import { DefinitionBatimentsMapMarkersService } from './map/map-markers.service';
import { DefinitionBatimentsMapLayersService } from './map/map-layers.service';
import { MapBatimentsContext } from './map/map-batiments.context';

@Component({
  selector: 'ipper-map-batiments',
  imports: [
    IconComponent,
    ButtonLinkComponent,
    FormFieldComponent,
    FieldLabelComponent,
    SelectInputComponent,
    AdressePipe,
    ButtonDirective,
  ],
  providers: [
    MapBatimentsContext,
    DefinitionBatimentsMap,
    DefinitionBatimentsMapInteractionService,
    DefinitionBatimentsMapMarkersService,
    DefinitionBatimentsMapLayersService,
  ],
  templateUrl: './map-batiments.component.html',
  styleUrl: './map-batiments.component.less',
})
export class MapBatimentsComponent {
  readonly mapCenter = input<[number, number]>();
  readonly useMergedShapes = input(false, { transform: booleanAttribute });

  /** Géométries affichées : RNB par bâtiment, ou formes fusionnées si `useMergedShapes`. */
  readonly featureList =
    input.required<Map<LayerKey, Feature<MultiPolygon, FeatureProperties>[]>>();
  readonly siteShape =
    input.required<FeatureCollection<MultiPolygon, { parcelleId: string }>>();
  readonly siteName = input<string>('');
  readonly siteAdress = input<string | null>(null);
  readonly batiments = input<{ id: string; nom: string }[]>([]);
  readonly buildingColors = input<Map<string, string>>(new Map());
  readonly adresses = input<AdresseBan[]>([]);

  readonly hoveredRnb = model<string | null>(null);
  readonly selectedRnb = model<string | null>(null);
  readonly selectedBatiment = model<LayerKey | null>(null);

  readonly rnbMoved = output<{ rnbId: string; layerKey: LayerKey }>();
  readonly batimentCreatedFromRnb = output<string>();

  private readonly _mapContainer = viewChild<ElementRef<HTMLElement>>('mapContainer');

  private _context = inject(MapBatimentsContext);
  private _mapService = inject(DefinitionBatimentsMap);
  private _destroyRef = inject(DestroyRef);

  public readonly batimentsOptions = computed(() => [
    { label: 'Aucun', value: 'dissociated', index: -1 },
    ...this.batiments().map((batiment, index) => ({
      label: batiment.nom,
      value: batiment.id,
      index,
    })),
  ]);
  public readonly selectedBuildingIndex = computed(() => {
    const selectedBatiment = this.selectedBatiment();
    if (selectedBatiment === null || selectedBatiment === 'dissociated') return null;
    return this.batiments().findIndex((b) => b.id === selectedBatiment);
  });
  public readonly selectedRnbFeature = computed(() => {
    const rnbId = this.selectedRnb();
    if (rnbId === null) return null;
    for (const features of this.featureList().values()) {
      const rnb = features.find((f) => f.properties.id === rnbId);
      if (rnb !== undefined) {
        return rnb;
      }
    }
    return null;
  });

  constructor() {
    this._context.hoveredRnb = this.hoveredRnb;
    this._context.selectedRnb = this.selectedRnb;
    this._context.selectedBatiment = this.selectedBatiment;
    this._context.buildingColors = this.buildingColors;
    this._context.featureList = this.featureList;

    afterNextRender({
      write: () => {
        // Configurer le mode de la carte
        this._mapService.useMergedMap.set(this.useMergedShapes());

        const mapContainer = this._mapContainer();
        if (mapContainer !== undefined) {
          this._mapService.init(
            mapContainer.nativeElement,
            this.siteShape(),
            this.featureList(),
          );
        }

        // Attendre la fin de l'animation CSS avant de recentrer la carte
        setTimeout(
          () => {
            this._mapService.centerMap(this.siteShape());
          },
          this.useMergedShapes() ? 300 : 0,
        );
      },
    });

    effect(() => {
      const buildingList = this.featureList();
      const mapLoaded = this._mapService.mapLoaded();

      if (mapLoaded && buildingList !== undefined) {
        untracked(() => {
          this._mapService.generateBuildingsSources(buildingList);
        });
      }
    });

    this._destroyRef.onDestroy(() => {
      this._mapService.destroy();
    });
  }

  clearSelection(): void {
    this.selectedBatiment.set(null);
    this.selectedRnb.set(null);
  }

  /**
   * Supprime un rnb d'un bâtiment et le place dans les dissociés
   */
  removeFromBuilding(rnbId: string | undefined): void {
    if (rnbId !== undefined) {
      this.rnbMoved.emit({ rnbId, layerKey: 'dissociated' });
    }
  }

  createNewBuildingFrom(rnbId: string | undefined): void {
    if (rnbId) {
      this.batimentCreatedFromRnb.emit(rnbId);
    }
  }

  moveRnb(value: string | null): void {
    if (value === null) return;
    this.selectedBatiment.set(value);
    const selectedRnb = this.selectedRnb();
    if (selectedRnb !== null) this.rnbMoved.emit({ rnbId: selectedRnb, layerKey: value });
  }
}
