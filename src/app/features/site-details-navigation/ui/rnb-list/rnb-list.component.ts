import { Component, inject } from '@angular/core';
import { SiteDetailsNavigationFacade } from '@features/site-details-navigation/site-details-navigation.facade';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-rnb-list',
  imports: [IconComponent],
  templateUrl: './rnb-list.component.html',
  styleUrl: './rnb-list.component.less',
})
export class RnbListComponent {
  private readonly _facade = inject(SiteDetailsNavigationFacade);
  protected readonly rnbList = this._facade.rnbList;
  protected readonly hasRnbAssocies = this._facade.hasRnbAssocies;
  protected readonly isRnbDataReady = this._facade.isRnbDataReady;
}
