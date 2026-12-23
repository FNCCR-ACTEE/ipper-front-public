import { Component, inject } from '@angular/core';
import { SiteDetailsNavigationFacade } from '@features/site-details-navigation/site-details-navigation.facade';
import { MapComponent } from '@shared/components/map/map.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-site-details-map',
  imports: [MapComponent, IconComponent, ButtonDirective],
  templateUrl: './site-details-map.component.html',
  styleUrl: './site-details-map.component.less',
})
export class SiteDetailsMapComponent {
  private _facade = inject(SiteDetailsNavigationFacade);
  protected readonly selectedSite = this._facade.selectedSite;
  protected readonly show3DMap = this._facade.show3DMap;
  protected readonly batimentShapes = this._facade.batimentShapes;
  protected readonly siteShape = this._facade.siteShapes;
  protected readonly selectedBatimentId = this._facade.selectedBatimentId;
  protected readonly batimentListId = this._facade.batimentListId;
  protected readonly isRnbDataReady = this._facade.isRnbDataReady;

  protected selectBatiment(batId: string): void {
    this._facade.showBatiment(batId);
  }

  protected goToReconfiguration(): void {
    this._facade.openReconfigurationModal();
  }
}
