import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FirstConnectionTunnelFacade } from '@features/first-connection/first-connection-tunnel.facade';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CguOptInComponent } from '../cgu-opt-in/cgu-opt-in.component';

@Component({
  selector: 'ipper-children-management',
  imports: [ButtonCardComponent, IconComponent, CguOptInComponent],
  templateUrl: './children-management.component.html',
  styleUrls: ['../first-connection-shared.less', './children-management.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChildrenManagementComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);
  protected readonly op = this._facade.op;
  protected readonly manageDescendants = this._facade.manageDescendants;

  protected setManageDescendants(manage: boolean): void {
    this._facade.setManageDescendants(manage);
  }
}
