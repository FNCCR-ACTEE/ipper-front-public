import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';

@Component({
  selector: 'ipper-unknown-public-op',
  templateUrl: './unknown-public-op.component.html',
  styleUrls: ['../first-connection-shared.less', './unknown-public-op.component.less'],
  imports: [
    ButtonDirective,
    IconComponent,
    BadgeComponent,
    InfoboxComponent,
    NgOptimizedImage,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UnknownPublicOpComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly organisme = this._facade.detectedOrganisme;
  protected readonly user = this._facade.user;
  protected readonly demandeStatus = this._facade.unknownPublicOpDemandeStatus;
  protected readonly demandeSentLabel = this._facade.demandeSentLabel;
  protected readonly isSendingRequest = this._facade.unknownOpRequestPending;

  protected sendRequest(): void {
    if (this.isSendingRequest() || this.demandeStatus() === 'pending') {
      return;
    }
    void this._facade.sendUnknownPublicOpRequest();
  }
}
