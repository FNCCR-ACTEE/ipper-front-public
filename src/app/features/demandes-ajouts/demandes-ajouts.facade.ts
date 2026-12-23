import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AdminRoutes } from '@features/admin-sidebar/admin-sidebar.facade';
import { AdminSidebarStore } from '@features/admin-sidebar/admin-sidebar.store';
import { DemandesAjoutsTab } from './demandes-ajouts.model';
import { DemandesAjoutsTabsStore } from './demandes-ajouts-tabs.store';

@Injectable()
export class DemandesAjoutsFacade {
  private readonly _adminSidebarStore = inject(AdminSidebarStore);
  private readonly _tabsStore = inject(DemandesAjoutsTabsStore);
  private readonly _router = inject(Router);

  public readonly pendingTotal = this._adminSidebarStore.demandesPendingTotal;
  public readonly pendingCountByType = this._adminSidebarStore.demandesPendingCountByType;
  public readonly activeTab = this._tabsStore.lastTab;

  public goTo(tab: DemandesAjoutsTab): void {
    if (tab === this.activeTab()) {
      return;
    }
    void this._router.navigate(['/admin', AdminRoutes.DEMANDES_AJOUTS, tab]);
  }
}
