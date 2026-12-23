import { Injectable, inject } from '@angular/core';
import { MapSourcesService } from './map-sources.service';
import { MapMarkersService } from './map-markers.service';

@Injectable()
export class MapSelectionService {
  private readonly _sourcesService = inject(MapSourcesService);
  private readonly _markersService = inject(MapMarkersService);

  selectFeature(selectedBatiments: string[]): void {
    this._markersService.markers.forEach(({ id, element }) => {
      element
        .querySelector('.map-marker-index')
        ?.classList.toggle('map-marker-index-selected', selectedBatiments.includes(id));
    });

    if (!this._sourcesService.hasExtrusionLayer) {
      return;
    }

    this._sourcesService.extrusionLayer.setSelection(selectedBatiments);
  }
}
