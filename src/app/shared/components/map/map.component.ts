import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { FeatureCollection } from 'geojson';
import { MapService, MapView } from './map.service';
import { MapPatternService } from './map-pattern.service';
import { MapSourcesService } from './map-sources.service';
import { MapMarkersService } from './map-markers.service';
import { MapSelectionService } from './map-selection.service';

@Component({
  selector: 'ipper-map',
  imports: [],
  templateUrl: './map.component.html',
  styleUrl: './map.component.less',
  preserveWhitespaces: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    MapService,
    MapPatternService,
    MapSourcesService,
    MapMarkersService,
    MapSelectionService,
  ],
})
export class MapComponent {
  public readonly batiments = input<FeatureCollection | null>(null);
  public readonly sites = input<FeatureCollection | null>(null);
  public readonly pitched = input(false, { transform: booleanAttribute });
  public readonly interactive = input(false, { transform: booleanAttribute });
  public readonly controls = input(false, { transform: booleanAttribute });
  public readonly selection = input<string[]>([]);
  public readonly showMap = input(false, { transform: booleanAttribute });
  public readonly animated = input(false, { transform: booleanAttribute });
  public readonly view = input<MapView | null>(null);
  public readonly mapLoaded = output<void>();
  public readonly clicked = output<string>();

  private readonly _mapContainer = viewChild.required<ElementRef>('mapContainer');
  private readonly _mapService = inject(MapService);

  constructor() {
    effect(() => {
      const batiments = this.batiments();
      const sites = this.sites();
      if (this._mapService.initialized && batiments !== null && sites !== null) {
        this._mapService.generateLayers(batiments, sites);
      }
    });

    effect(() => {
      this.selection();
      if (this._mapService.initialized && this._mapService.hasExtrusionLayer) {
        setTimeout(() => this._mapService.selectFeature(this.selection()));
      }
    });

    effect(() => {
      const view = this.view();
      if (this._mapService.initialized && view !== null) {
        this._mapService.jumpToView(view);
      }
    });

    afterNextRender(() => {
      this._mapService.init(this._mapContainer().nativeElement, {
        showMap: this.showMap(),
        pitched: this.pitched(),
        interactive: this.interactive(),
        controls: this.controls(),
      });
      this._mapService.initListeners({
        getSelectedBatiments: () => this.selection(),
        getAnimated: () => this.animated(),
        onMapLoaded: () => this.mapLoaded.emit(),
        onBatimentClick: (id) => this.clicked.emit(id),
      });
    });
  }
}
