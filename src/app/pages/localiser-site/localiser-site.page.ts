import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HeaderTunnelComponent } from '@shared/components/tunnel/header-tunnel.component';
import { LocaliserSiteHeaderComponent } from '@features/localiser-site/ui/localiser-site-header/localiser-site-header.component';
import { LocaliserSiteComponent } from '@features/localiser-site/ui/localiser-site.component';
import { LocaliserSiteFacade } from '@features/localiser-site/localiser-site.facade';
import { LocaliserSiteStore } from '@features/localiser-site/localiser-site.store';
import { AdresseSearchService } from '@features/localiser-site/adresse-search.service';
import { SiteProbableLocationService } from '@features/localiser-site/site-probable-location.service';
import { ParcelleGeocodeService } from '@features/localiser-site/parcelle-geocode.service';
import { LocaliserSiteForm } from '@features/localiser-site/localiser-site.form';
import { AbandonTrackable } from '@core/analytics/track-abandon';

@Component({
  selector: 'ipper-localiser-site-page',
  imports: [HeaderTunnelComponent, LocaliserSiteHeaderComponent, LocaliserSiteComponent],
  providers: [
    LocaliserSiteFacade,
    LocaliserSiteStore,
    AdresseSearchService,
    ParcelleGeocodeService,
    SiteProbableLocationService,
    LocaliserSiteForm,
  ],
  templateUrl: './localiser-site.page.html',
  styleUrl: './localiser-site.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocaliserSitePage implements AbandonTrackable {
  private readonly _facade = inject(LocaliserSiteFacade);

  isAbandoned(): boolean {
    return this._facade.isAbandoned();
  }
}
