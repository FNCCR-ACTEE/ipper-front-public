import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { UserAccountInfoComponent } from '@features/first-connection/ui/user-account-info/user-account-info.component';
import { OrganismSelectionComponent } from '@features/first-connection/ui/organism-selection/organism-selection.component';
import { VerificationDroitsComponent } from '@features/first-connection/ui/verification-droits/verification-droits.component';
import { PendingUserComponent } from '@features/first-connection/ui/pending/pending.component';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';

@Component({
  selector: 'ipper-private-entity-journey',
  templateUrl: './private-entity-journey.component.html',
  styleUrls: [
    '../first-connection-shared.less',
    './private-entity-journey.component.less',
  ],
  imports: [
    UserAccountInfoComponent,
    OrganismSelectionComponent,
    VerificationDroitsComponent,
    PendingUserComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivateEntityJourneyComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly op = this._facade.op;
  protected readonly step = this._facade.step;
}
