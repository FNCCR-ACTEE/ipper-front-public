import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { ReconfigurationParcellesFacade } from '../../reconfiguration-parcelles.facade';

@Component({
  selector: 'ipper-reconfiguration-parcelles-success',
  imports: [
    ButtonCardComponent,
    ButtonLinkComponent,
    IconComponent,
    InfoboxComponent,
    BadgeComponent,
    LinkComponent,
  ],
  templateUrl: './reconfiguration-parcelles-success.component.html',
  styleUrl: './reconfiguration-parcelles-success.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconfigurationParcellesSuccessComponent {
  private readonly _facade = inject(ReconfigurationParcellesFacade);

  protected readonly siteName = this._facade.siteName;
  protected readonly hasRemovedParcelles = this._facade.hasRemovedParcelles;

  protected goToSite(): void {
    this._facade.goToSite();
  }

  protected goToReconfigurationBatiment(): void {
    this._facade.goToReconfigurationBatiment();
  }

  protected goToSites(): void {
    this._facade.goToSites();
  }
}
