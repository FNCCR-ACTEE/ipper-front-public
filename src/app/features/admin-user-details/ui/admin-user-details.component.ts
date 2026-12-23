import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';

import { TeamManagementCardComponent } from '@features/team-management-list/ui/team-management-card/team-management-card.component';
import { UserGeneralInfoComponent } from '@shared/components/user-general-info/user-general-info.component';
import { UserRolesAndRightsComponent } from '@shared/components/user-roles-and-rights/user-roles-and-rights.component';
import { NgPlural, NgPluralCase } from '@angular/common';
import { RoleChoice, UserRole } from '@domains/authentication/authentication.models';
import { TeamPermissionRow } from '@domains/team-management/team-permission.model';
import { User } from '@domains/authentication/authentication.models';
import { DUMMY_USERS } from '@domains/team-management/team-management.utils';
import { AddCollectiviteAttachmentComponent } from './add-collectivite-attachment/add-collectivite-attachment.component';
import { AdminUserDetailsFacade } from '../admin-user-details.facade';

@Component({
  selector: 'ipper-admin-user-details',
  imports: [
    IconComponent,
    DetailsCardComponent,
    TeamManagementCardComponent,
    UserGeneralInfoComponent,
    UserRolesAndRightsComponent,
    AddCollectiviteAttachmentComponent,
    BadgeComponent,
    NgPlural,
    NgPluralCase,
    ButtonDirective,
    TooltipDirective,
  ],
  templateUrl: './admin-user-details.component.html',
  styleUrl: './admin-user-details.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUserDetailsComponent {
  private readonly _facade = inject(AdminUserDetailsFacade);

  protected readonly selectedUser = this._facade.selectedUser;
  protected readonly selectedUserDetail = this._facade.selectedUserDetail;
  protected readonly nombreConnexions = this._facade.selectedUserNombreConnexions;
  protected readonly isAdminRole = this._facade.isAdminRole;
  protected readonly selectedOpId = this._facade.selectedOpId;
  protected readonly userInitials = this._facade.userInitials;
  protected readonly roleOptions = this._facade.roleOptions;
  protected readonly isEditing = this._facade.isEditing;
  protected readonly isAdding = this._facade.isAdding;
  protected readonly canDeleteUserRoles = this._facade.canDeleteUserRoles;
  protected readonly canEditUserRoles = this._facade.canEditUserRoles;
  protected readonly draftRolesByOpId = this._facade.draftRolesByOpId;
  protected readonly canSaveRoles = this._facade.canSaveRoles;
  protected readonly hasCollectivites = this._facade.hasCollectivites;
  protected readonly isPending = this._facade.isPending;
  protected readonly canActivate = this._facade.canActivate;
  protected readonly activateDisabledReason = this._facade.activateDisabledReason;

  public readonly dummyUsers = signal<User[]>(DUMMY_USERS);

  protected onAddRoleClick(): void {
    this._facade.beginRoleAdd();
  }

  protected onActivateUserClick(): void {
    this._facade.openActivateUserModal();
  }

  protected onDeleteUserClick(): void {
    this._facade.openDeleteUserModal();
  }

  protected onEditRolesClick(): void {
    this._facade.beginRoleEdit();
  }

  protected onCancelRolesClick(): void {
    this._facade.cancelRoleEdit();
  }

  protected onRoleChangeForCollectivite(opId: string, role: UserRole | null): void {
    this._facade.setDraftRoleForCollectivite(opId, role);
  }

  protected onSaveRolesClick(): void {
    this._facade.saveRolesBatch();
  }

  protected getPermissionRows(opId: string): TeamPermissionRow[] {
    return this._facade.getPermissionRows(opId);
  }

  protected onDeleteUserRole(opId: string, role: UserRole) {
    const roleChoiceToDelete: RoleChoice = { opId, role };
    this._facade.deleteUserRole(roleChoiceToDelete);
  }
}
