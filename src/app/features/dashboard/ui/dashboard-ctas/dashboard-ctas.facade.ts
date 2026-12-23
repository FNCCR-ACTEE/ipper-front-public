import { inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';

@Injectable({ providedIn: 'root' })
export class DashboardCtasFacade {
  private readonly _navigation = inject(NavigationService);

  goToSiteCreation(): void {
    this._navigation.goTo(IpperRoutes.SITE_CREATION);
  }

  goToPdlCreation(): void {
    this._navigation.goTo(IpperRoutes.PDL_CREATION);
  }
}
