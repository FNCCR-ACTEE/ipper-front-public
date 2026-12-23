import { computed, inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { MON_ESPACE_TABS, MonEspaceTab } from './mon-espace.model';

@Injectable()
export class MonEspaceFacade {
  private readonly _navigation = inject(NavigationService);

  public readonly activeTab = computed<MonEspaceTab>(() =>
    this._navigation.isRouteActive([IpperRoutes.MON_ESPACE, MON_ESPACE_TABS.ORGANISME])
      ? MON_ESPACE_TABS.ORGANISME
      : MON_ESPACE_TABS.PROFIL,
  );

  public goTo(tab: MonEspaceTab): void {
    if (tab === this.activeTab()) {
      return;
    }
    this._navigation.navigate([IpperRoutes.MON_ESPACE, tab]);
  }
}
