import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ConsommationSiteFacade } from '../../consommation-site.facade';

@Component({
  selector: 'ipper-consommation-site-tabs',
  imports: [IconComponent, IconEnergyComponent],
  templateUrl: './consommation-site-tabs.component.html',
  styleUrl: './consommation-site-tabs.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationSiteTabsComponent {
  private readonly _facade = inject(ConsommationSiteFacade);

  protected readonly tabs = this._facade.tabs;
  protected readonly activeTab = this._facade.activeTab;
  protected readonly onTabClick = this._facade.onTabClick;
  protected readonly tabLabel = this._facade.tabLabel;
}
