import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, inject } from '@angular/core';
import { OpStore } from '@domains/op/op.store';
import { DashboardKpisFacade } from '../dashboard-kpis.facade';

@Component({
  selector: 'ipper-dashboard-kpis',
  templateUrl: './dashboard-kpis.component.html',
  styleUrls: ['./dashboard-kpis.component.less'],
  imports: [IconComponent, TooltipDirective],
  providers: [DashboardKpisFacade],
})
export class DashboardKpisComponent {
  private readonly _opStore = inject(OpStore);
  public readonly selectedOp = this._opStore.selectedOpData;
  public readonly _dashboardKpisFacade = inject(DashboardKpisFacade);

  public readonly kpis = this._dashboardKpisFacade.getKpis;
}
