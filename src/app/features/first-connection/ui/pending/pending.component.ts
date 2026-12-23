import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FirstConnectionTunnelFacade } from '@features/first-connection/first-connection-tunnel.facade';

@Component({
  selector: 'ipper-pending-user',
  templateUrl: './pending.component.html',
  styleUrls: ['../first-connection-shared.less', './pending.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, IconComponent, ButtonDirective],
})
export class PendingUserComponent {
  private _facade = inject(FirstConnectionTunnelFacade);
  protected user = this._facade.user;
  protected demandeSentLabel = this._facade.demandeSentLabel;
}
