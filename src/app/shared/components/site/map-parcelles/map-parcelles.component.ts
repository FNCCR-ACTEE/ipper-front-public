import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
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
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Parcelle, RNBFeatureProperties } from '@domains/sites/site-creation.models';
import { DefinitionParcelleMap } from './map-parcelles.map';
import { FeatureExtractService } from './map/services/feature-extract.service';
import { MapLayerManagerService } from './map/services/map-layer-manager.service';
import { MapInteractionService } from './map/services/map-interaction.service';
import { ParcelleMarkerService } from './map/services/parcelle-marker.service';
import { MapParcellesContext } from './map/map-parcelles.context';

@Component({
  selector: 'ipper-map-parcelles',
  imports: [ButtonComponent, IconComponent],
  providers: [
    MapParcellesContext,
    DefinitionParcelleMap,
    FeatureExtractService,
    MapLayerManagerService,
    MapInteractionService,
    ParcelleMarkerService,
  ],
  templateUrl: './map-parcelles.component.html',
  styleUrl: './map-parcelles.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapParcellesComponent {
  readonly mapCenter = model<[number, number] | null>();
  readonly interactive = input(true, { transform: booleanAttribute });

  /** Références cadastrales des parcelles sélectionnées. */
  readonly parcelles = input.required<string[]>();
  readonly siteShape =
    input.required<FeatureCollection<MultiPolygon, { parcelleId: string }>>();
  readonly rnbFeatures = input<Feature<MultiPolygon, RNBFeatureProperties>[]>([]);
  /** Parcelles sélectionnées dont la géométrie doit être extraite de la carte. */
  readonly pendingParcelles = input<string[]>([]);

  readonly parcelleAdded = output<Parcelle>();
  readonly parcelleRemoved = output<string>();
  readonly parcelleClicked = output<void>();
  readonly parcellesResolved = output<Parcelle[]>();

  private _mapService = inject(DefinitionParcelleMap);
  private _context = inject(MapParcellesContext);
  private _destroyRef = inject(DestroyRef);

  private readonly _mapContainer = viewChild<ElementRef<HTMLElement>>('mapContainer');
  private readonly _mapLoaded = this._mapService.mapLoaded;
  private _initialFramingDone = false;
  public readonly selectedParcelle = computed(() => this._mapService.selectedParcelle());
  protected readonly isAddedToForm = computed(() => {
    const selectedParcelle = this.selectedParcelle();
    return this.parcelles().some(
      (parcelle) => selectedParcelle?.referenceCadastrale === parcelle,
    );
  });

  constructor() {
    this._context.siteShape = this.siteShape;
    this._context.rnbFeatures = this.rnbFeatures;
    this._context.pendingParcelles = this.pendingParcelles;
    this._context.parcelleClicked = this.parcelleClicked;
    this._context.parcellesResolved = this.parcellesResolved;

    afterNextRender({
      write: () => {
        const container = this._mapContainer();

        if (container !== undefined) {
          this._mapService.init(container.nativeElement);
        }
      },
    });
    effect(() => {
      const coordinates = this.mapCenter();
      const mapLoaded = this._mapLoaded();
      if (!mapLoaded) {
        return;
      }
      if (!this._initialFramingDone) {
        this._initialFramingDone = true;
        const siteShape = untracked(this.siteShape);
        if (siteShape.features.length > 0) {
          this._mapService.fitToParcelles(siteShape);
          return;
        }
      }
      if (coordinates !== null && coordinates !== undefined) {
        this._mapService.centerMap(coordinates);
      }
    });
    effect(() => {
      const interactive = this.interactive();
      const mapLoaded = this._mapLoaded();
      if (mapLoaded && interactive === false) {
        this._mapService.disableInteractions();
        this._mapService.clearCurrentSelection();
      } else if (mapLoaded) {
        this._mapService.enableInteractions();
      }
    });

    this._destroyRef.onDestroy(() => {
      this.mapCenter.set(this._mapService.lastCoordinates());
      this._mapService.destroy();
    });
  }

  /**
   * Supprime la sélection de la parcelle courante
   */
  public clearSelection(): void {
    this._mapService.clearCurrentSelection();
  }

  public addToForm(parcelle: Parcelle): void {
    this.parcelleAdded.emit(parcelle);
  }

  /**
   * Supprime la parcelle du formulaire et la dé-sélectionne sur la carte
   */
  public removeFromForm(parcelleId: string): void {
    this.parcelleRemoved.emit(parcelleId);
  }
}
