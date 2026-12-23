import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SitesMapStore } from './sites-map/sites-map.store';
import { SitesMapFacade } from './sites-map/sites-map.facade';
import { SitesMapComponent } from './sites-map/sites-map.component';

@Component({
  selector: 'ipper-sites-map-wrapper',
  imports: [SitesMapComponent],
  templateUrl: './sites-map-wrapper.component.html',
  styleUrl: './sites-map-wrapper.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SitesMapFacade, SitesMapStore],
})
export class SitesMapWrapperComponent {}
