import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { IdentiteSiteStore } from '@features/identite-site/identite-site.store';
import { NavSiteDetailsAndBatimentsComponent } from '@features/site-details-navigation/ui/batiments-navigation/batiments-navigation.component';
import { SiteDetailsMapComponent } from '@features/site-details-navigation/ui/site-details-map/site-details-map.component';
import { IdentiteSiteFormService } from '@features/identite-site/forms/identite-site.form';
import { SiteDetailsNavigationStore } from '@features/site-details-navigation/site-details-navigation.store';
import { SiteDetailsNavigationFacade } from '@features/site-details-navigation/site-details-navigation.facade';
import { IdentiteBatimentStore } from '@features/identite-batiment/identite-batiment.store';
import { IdentiteBatimentFacade } from '@features/identite-batiment/identite-batiment.facade';
import { RnbListComponent } from '@features/site-details-navigation/ui/rnb-list/rnb-list.component';
import { NavigationService } from '@core/navigation/navigation.service';

@Component({
  selector: 'ipper-site-details',
  imports: [
    RouterOutlet,
    NavSiteDetailsAndBatimentsComponent,
    SiteDetailsMapComponent,
    RnbListComponent,
  ],
  providers: [
    IdentiteSiteStore,
    IdentiteBatimentStore,
    IdentiteSiteFormService,
    IdentiteBatimentFacade,
    IdentiteSiteFacade,
    SiteDetailsNavigationStore,
    SiteDetailsNavigationFacade,
  ],
  templateUrl: './site-details.page.html',
  styleUrl: './site-details.page.less',
})
export class SiteDetailsPage {
  public siteId = input.required<string>();

  private readonly _siteDetailsFacade = inject(IdentiteSiteFacade);
  private readonly _navigationService = inject(NavigationService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  protected readonly isSiteDetails = computed(() => {
    const currentUrl = this._navigationService.currentUrl();
    return !currentUrl.includes('historique') && !currentUrl.includes('/consommation');
  });

  private readonly _routeBatimentId = toSignal(
    this._router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this._getRouteBatimentId()),
    ),
    { initialValue: this._getRouteBatimentId() },
  );

  constructor() {
    effect(() => {
      const siteId = this.siteId();
      const batimentId = this._routeBatimentId();
      untracked(() => {
        this._siteDetailsFacade.setSelectedSiteId(siteId);
        this._siteDetailsFacade.setSelectedBatimentId(batimentId);
      });
    });
  }

  private _getRouteBatimentId(): string | null {
    let route: ActivatedRoute | null = this._route;
    while (route) {
      const batimentId = route.snapshot.paramMap.get('batimentId');
      if (batimentId) {
        return batimentId;
      }
      route = route.firstChild;
    }
    return null;
  }
}
