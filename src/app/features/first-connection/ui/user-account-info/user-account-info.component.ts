import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';

@Component({
  selector: 'ipper-user-account-info',
  templateUrl: './user-account-info.component.html',
  styleUrls: ['../first-connection-shared.less', './user-account-info.component.less'],
  imports: [ButtonLinkComponent, BadgeComponent, IconComponent, InfoboxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserAccountInfoComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly op = this._facade.op;
  protected readonly user = this._facade.user;
  protected readonly proconnectSiren = this._facade.proconnectSiren;
  protected readonly isPrivateOrganisme = this._facade.isPrivateOrganisme;

  protected onConnectOtherAccount(): void {
    this._facade.logout();
  }

  protected contactSupport(): void {
    this._facade.contactSupport('unknown_private_entity');
  }
}
