import { Component, inject } from '@angular/core';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { UsagesUtils } from '@shared/tools/usages.utils';

@Component({
  selector: 'ipper-repartition-graph',
  imports: [IconComponent, TooltipDirective],
  templateUrl: './repartition-graph.component.html',
  styleUrl: './repartition-graph.component.less',
})
export class RepartitionGraphComponent {
  private readonly _facade = inject(PdlDetailsFacade);
  protected readonly sitesRepartition = this._facade.sitesRepartition;
  protected readonly remainingPercentage = this._facade.remainingPercentage;
  protected readonly totalPercentage = this._facade.totalPercentage;
  protected readonly hoveredSite = this._facade.hoveredSiteId;
  protected readonly selectedSite = this._facade.selectedSiteId;
  protected readonly getUsageColor = UsagesUtils.getUsageColor;

  protected selectSite(siteId: string): void {
    this._facade.toggleRepartition(siteId);
  }

  protected hoverSite(siteId: string | null): void {
    this._facade.hoverRepartition(siteId);
  }
}
