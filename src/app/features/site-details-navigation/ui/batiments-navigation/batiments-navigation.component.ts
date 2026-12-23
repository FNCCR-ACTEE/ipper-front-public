import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { CheckOverflowDirective } from '@shared/directives/check-overflow.directive';
import { SiteDetailsNavigationFacade } from '@features/site-details-navigation/site-details-navigation.facade';

export interface NavBatimentItem {
  id: string;
  name: string;
  rnb?: string[];
}

@Component({
  selector: 'ipper-batiments-navigation',
  imports: [IconComponent, TooltipDirective, CheckOverflowDirective],
  templateUrl: './batiments-navigation.component.html',
  styleUrl: './batiments-navigation.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavSiteDetailsAndBatimentsComponent {
  private _facade = inject(SiteDetailsNavigationFacade);
  readonly isSiteShown = this._facade.isSiteShown;
  readonly selectedSiteId = this._facade.selectedSite;
  readonly selectedBatimentId = this._facade.selectedBatimentId;
  readonly batiments = this._facade.batiments;

  onSiteClick(): void {
    this._facade.showSite();
  }

  onBatimentClick(batimentId: string): void {
    this._facade.showBatiment(batimentId);
  }
}
