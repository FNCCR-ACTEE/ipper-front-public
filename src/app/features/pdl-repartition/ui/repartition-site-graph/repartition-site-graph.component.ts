import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { UsagesUtils } from '@shared/tools/usages.utils';

@Component({
  selector: 'ipper-repartition-site-graph',
  imports: [IconComponent, TooltipDirective],
  templateUrl: './repartition-site-graph.component.html',
  styleUrl: './repartition-site-graph.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepartitionSiteGraphComponent {
  private readonly _facade = inject(PdlRepartitionFacade);
  protected readonly siteBars = this._facade.siteBars;
  protected readonly remainingPercent = this._facade.remainingPercent;
  protected readonly totalPercent = this._facade.totalPercent;
  protected readonly getUsageColor = UsagesUtils.getUsageColor;
}
