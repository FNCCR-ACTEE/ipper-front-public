import { inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AdminRoutes } from '@features/admin-sidebar/admin-sidebar.facade';
import { AdminSidebarStore } from '@features/admin-sidebar/admin-sidebar.store';
import { DeclarationsPerimetreTab } from './declarations-perimetre.model';
import { DeclarationsPerimetreTabsStore } from './declarations-perimetre-tabs.store';

@Injectable()
export class DeclarationsPerimetreFacade {
  private readonly _adminSidebarStore = inject(AdminSidebarStore);
  private readonly _tabsStore = inject(DeclarationsPerimetreTabsStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _navigation = inject(NavigationService);

  public readonly aVerifierCount = this._adminSidebarStore.verificationsAVerifierTotal;
  public readonly activeTab = this._tabsStore.lastTab;
  public readonly canWriteAdministration = this._authStore.canWriteAdministration;

  public goTo(tab: DeclarationsPerimetreTab): void {
    if (tab === this.activeTab()) {
      return;
    }
    this._navigation.navigateAdmin([AdminRoutes.DECLARATIONS_PERIMETRE, tab]);
  }
}
