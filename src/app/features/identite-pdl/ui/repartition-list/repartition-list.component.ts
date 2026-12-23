import { Component, inject } from '@angular/core';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { BatimentHpeIconComponent } from '@shared/components/batiment-hpe-icon/batiment-hpe-icon.component';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { HpeUtils } from '@shared/tools/hpe.utils';
import { UsagesUtils } from '@shared/tools/usages.utils';

@Component({
  selector: 'ipper-repartition-list',
  imports: [BadgeComponent, IconComponent, BatimentHpeIconComponent, TooltipDirective],
  templateUrl: './repartition-list.component.html',
  styleUrl: './repartition-list.component.less',
})
export class RepartitionListComponent {
  private readonly _facade = inject(PdlDetailsFacade);
  protected readonly sitesRepartition = this._facade.sitesRepartition;
  protected readonly selectedSiteId = this._facade.selectedSiteId;
  protected readonly hoveredSiteId = this._facade.hoveredSiteId;
  protected readonly remainingPercent = this._facade.remainingPercentage;
  protected readonly getUsageColor = UsagesUtils.getUsageColor;
  protected readonly getUsageIcon = UsagesUtils.getUsageIcon;
  protected readonly getUsageLabel = UsagesUtils.getUsageLabel;
  protected readonly getHpeTooltip = HpeUtils.getHpeTooltip;
  protected readonly getHpeTooltipTitle = HpeUtils.getHpeTooltipTitle;

  protected selectSite(siteId: string): void {
    this._facade.toggleRepartition(siteId);
  }

  protected hoverSite(siteId: string | null): void {
    this._facade.hoverRepartition(siteId);
  }

  protected goToSite(siteId: string): void {
    this._facade.goToSite(siteId);
  }
}
