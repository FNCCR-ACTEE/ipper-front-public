import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { UserAccountInfoComponent } from '../user-account-info/user-account-info.component';
import { RoleSelectionComponent } from '../role-selection/role-selection.component';
import { FirstConnectionSuccessComponent } from '../success/first-connection-success.component';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { ChildrenManagementComponent } from '../children-management/children-management.component';

@Component({
  selector: 'ipper-known-op-journey',
  templateUrl: './known-op-journey.component.html',
  styleUrls: ['../first-connection-shared.less', './known-op-journey.component.less'],
  imports: [
    UserAccountInfoComponent,
    RoleSelectionComponent,
    FirstConnectionSuccessComponent,
    ChildrenManagementComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnownOpJourneyComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly op = this._facade.op;
  protected readonly step = this._facade.step;
  protected readonly isSuccess = this._facade.isSuccess;
  protected readonly hasChildren = this._facade.hasChildren;
}
