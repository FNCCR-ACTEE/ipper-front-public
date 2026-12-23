import { Injectable, inject } from '@angular/core';
import { DashboardKpisStore } from '@features/dashboard/ui/dashboard-kpis/dashboard-kpis.store';

@Injectable()
export class DashboardKpisFacade {
  private _dashboardKpisStore = inject(DashboardKpisStore);
  public readonly getKpis = this._dashboardKpisStore.getKpis;
}
