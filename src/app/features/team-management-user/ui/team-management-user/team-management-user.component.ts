import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';

import { TeamManagementCardComponent } from '@features/team-management-list/ui/team-management-card/team-management-card.component';
import { UserGeneralInfoComponent } from '@shared/components/user-general-info/user-general-info.component';
import { UserRolesAndRightsComponent } from '@shared/components/user-roles-and-rights/user-roles-and-rights.component';
import { User, UserRole } from '@domains/authentication/authentication.models';
import { DUMMY_USERS } from '@domains/team-management/team-management.utils';
import {
  NO_PERMISSION_MESSAGE,
  SELF_ACTION_MESSAGE,
} from '@shared/constants/permission-messages.constants';
import { TeamManagementUserFacade } from '../../team-management-user.facade';

@Component({
  selector: 'ipper-team-management-user',
  imports: [
    ButtonDirective,
    IconComponent,
    TooltipDirective,
    DetailsCardComponent,
    TeamManagementCardComponent,
    UserGeneralInfoComponent,
    UserRolesAndRightsComponent,
  ],
  templateUrl: './team-management-user.component.html',
  styleUrl: './team-management-user.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamManagementUserComponent {
  private readonly _facade = inject(TeamManagementUserFacade);

  protected readonly isRoleEditMode = this._facade.isRoleEditMode;
  protected readonly selectedRole = this._facade.selectedRole;
  protected readonly selectedUserDetail = this._facade.selectedUserDetail;
  protected readonly selectedUser = this._facade.selectedUser;
  protected readonly selectedUserRoleForOp = this._facade.selectedUserRoleForOp;
  protected readonly isAdminRole = this._facade.isAdminRole;
  protected readonly roleOptions = this._facade.roleOptions;
  protected readonly selectedOpId = this._facade.selectedOpId;
  protected readonly userInitials = this._facade.userInitials;
  protected readonly selectedCollectivite = this._facade.selectedCollectivite;
  protected readonly permissionRows = this._facade.permissionRows;
  protected readonly canWrite = this._facade.canWrite;
  protected readonly canDelete = this._facade.canDelete;
  protected readonly isCurrentUser = this._facade.isCurrentUser;
  protected readonly canRevoke = computed(
    () => this.canDelete() && !this.isCurrentUser(),
  );
  protected readonly canEditRoles = computed(
    () => this.canWrite() && !this.isCurrentUser(),
  );
  protected get NO_PERMISSION_MESSAGE() {
    return NO_PERMISSION_MESSAGE;
  }
  protected get SELF_ACTION_MESSAGE() {
    return SELF_ACTION_MESSAGE;
  }

  public dummyUsers = signal<User[]>(DUMMY_USERS);

  protected onEditRolesClick(): void {
    this._facade.setSelectedRole(this.selectedCollectivite()?.currentRole ?? null);
    this._facade.setIsRoleEditMode(true);
  }

  protected onCancelRolesClick(): void {
    this._facade.setSelectedRole(this.selectedCollectivite()?.currentRole ?? null);
    this._facade.setIsRoleEditMode(false);
  }

  protected onRoleChange(role: UserRole | null): void {
    if (role) {
      this._facade.setSelectedRole(role);
    }
  }

  protected async onSaveRolesClick(): Promise<void> {
    await this._facade.onSaveRoles();
  }

  protected revokeUser(): void {
    this._facade.openRevoquerUtilisateurModal();
  }
}
