import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { RolePermission } from '../../models/first-connection-tunnel.models';
import { CguOptInComponent } from '../cgu-opt-in/cgu-opt-in.component';

@Component({
  selector: 'ipper-role-selection',
  templateUrl: './role-selection.component.html',
  styleUrls: ['../first-connection-shared.less', './role-selection.component.less'],
  imports: [
    BadgeComponent,
    ButtonCardComponent,
    IconComponent,
    InfoboxComponent,
    CguOptInComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleSelectionComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected get USER_ROLE() {
    return USER_ROLE;
  }
  protected readonly op = this._facade.op;
  protected readonly proconnectSiren = this._facade.proconnectSiren;
  protected readonly selectedRole = this._facade.selectedRole;
  protected readonly hasChildren = this._facade.hasChildren;
  protected readonly permissions = this._facade.permissions;

  protected isAllowed(permission: RolePermission, role: UserRole): boolean {
    return role === USER_ROLE.ADMIN || permission.allowedForMember;
  }

  protected onSelectRole(role: UserRole): void {
    this._facade.selectRole(role);
  }
}
