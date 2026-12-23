import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { LocaliserSiteFacade } from '../localiser-site.facade';
import { UnlocatedSiteListComponent } from './unlocated-site-list/unlocated-site-list.component';
import { LocalizedSitesComponent } from './localized-sites/localized-sites.component';
import { MapLocaliserComponent } from './map-localiser/map-localiser.component';

@Component({
  selector: 'ipper-localiser-site',
  imports: [
    UnlocatedSiteListComponent,
    LocalizedSitesComponent,
    MapLocaliserComponent,
    LinkComponent,
    IconComponent,
    LoaderComponent,
  ],
  templateUrl: './localiser-site.component.html',
  styleUrl: './localiser-site.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocaliserSiteComponent {
  private readonly _facade = inject(LocaliserSiteFacade);

  protected readonly isLoading = this._facade.isLoading;
  protected readonly mapCenter = this._facade.mapCenter;
  protected readonly nonLocatedSiteLength = this._facade.nonLocatedSiteLength;
  protected readonly localizedSites = this._facade.localizedSites;

  goToSites(): void {
    this._facade.leaveTunnel();
  }
}
