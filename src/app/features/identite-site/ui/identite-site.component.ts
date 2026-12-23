import { Component, inject } from '@angular/core';
import { FicheSiteComponent } from '@features/identite-site/ui/fiche-site/fiche-site.component';
import { BatimentListCardComponent } from '@features/identite-site/ui/batiment-list-card/batiment-list-card.component';
import { EnergieListCardComponent } from '@features/identite-site/ui/energie-list-card/energie-list-card.component';
import { IdentiteSiteFacade } from '@features/identite-site/identite-site.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { StatusSwitchComponent } from '@shared/components/status-switch/status-switch.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { SiteNotLocatedCardComponent } from '@features/identite-site/ui/site-not-located-card/site-not-located-card.component';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import { BandeauReconfigurationComponent } from './bandeau-reconfiguration/bandeau-reconfiguration.component';

@Component({
  selector: 'ipper-identite-site',
  imports: [
    BatimentListCardComponent,
    EnergieListCardComponent,
    FicheSiteComponent,
    IconComponent,
    ButtonComponent,
    BadgeComponent,
    StatusSwitchComponent,
    TooltipDirective,
    SiteNotLocatedCardComponent,
    IconStatusComponent,
    BandeauReconfigurationComponent,
  ],
  templateUrl: './identite-site.component.html',
  styleUrl: './identite-site.component.less',
})
export class IdentiteSiteComponent {
  private _facade = inject(IdentiteSiteFacade);

  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected readonly siteName = this._facade.siteName;
  protected readonly selectedSite = this._facade.selectedSite;
  protected readonly isVerified = this._facade.isVerified;
  protected readonly isNotLocated = this._facade.isNotLocated;
  protected readonly canDelete = this._facade.canDelete;

  onDownload(): void {
    // TODO: implémenter l'export
  }

  onShare(): void {
    // TODO: implémenter le partage
  }

  onDelete(): void {
    const selectedSite = this.selectedSite();
    if (selectedSite) {
      this._facade.goToDeleteSite(selectedSite.id);
    }
  }

  updateVerified(isVerified: boolean): void {
    this._facade.updateVerified(isVerified);
  }
}
