import { inject, Injectable } from '@angular/core';
import { RoleChoice, UserRole } from '@domains/authentication/authentication.models';
import { TeamPermissionRow } from '@domains/team-management/team-permission.model';
import { NotificationService } from '@shared/components/notification/notification.service';
import { injectModal } from '@shared/components/modal/modal.service';

import {
  AdminUserActivationComponent,
  AdminUserActivationData,
} from '@shared/modals/admin-user-activation/admin-user-activation.component';
import { AdminUserDeletionComponent } from '@shared/modals/admin-user-deletion/admin-user-deletion.component';
import { AdminUserRoleDeletionComponent } from '@shared/modals/admin-user-role-deletion/admin-user-role-deletion.component';
import { NavigationService } from '@core/navigation/navigation.service';
import { OP } from '@domains/op/op.models';
import { AdminUserDetailsStore } from './admin-user-details.store';

@Injectable()
export class AdminUserDetailsFacade {
  private readonly _store = inject(AdminUserDetailsStore);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();
  private readonly _navigationService = inject(NavigationService);

  readonly selectedUser = this._store.selectedUser;
  readonly selectedUserDetail = this._store.selectedUserDetail;
  readonly selectedUserNombreConnexions = this._store.selectedUserNombreConnexions;
  readonly selectedUserRoleForOp = this._store.selectedUserRoleForOp;
  readonly isAdminRole = this._store.isAdminRole;
  readonly selectedOpId = this._store.selectedOpId;
  readonly userInitials = this._store.userInitials;
  readonly roleOptions = this._store.roleOptions;
  readonly roleEditMode = this._store.userActionMode;
  readonly isEditing = this._store.isEditing;
  readonly isAdding = this._store.isAdding;
  readonly canDeleteUserRoles = this._store.canDeleteUserRoles;
  readonly canEditUserRoles = this._store.canEditUserRoles;
  readonly draftRolesByOpId = this._store.draftRolesByOpId;
  readonly canSaveRoles = this._store.canSaveRoles;
  readonly hasCollectivites = this._store.hasCollectivites;
  readonly isPending = this._store.isPending;
  readonly canActivate = this._store.canActivate;
  readonly activateDisabledReason = this._store.activateDisabledReason;

  setSelectedUserId(userId: string): void {
    this._store.setSelectedUserId(userId);
  }

  beginRoleEdit(): void {
    this._store.beginRoleEdit();
  }

  cancelRoleEdit(): void {
    this._store.cancelRoleAction();
  }

  setDraftRoleForCollectivite(opId: string, role: UserRole | null): void {
    if (role) {
      this._store.setDraftRoleForCollectivite(opId, role);
    }
  }

  async saveRolesBatch(): Promise<void> {
    const result = await this._store.saveRolesBatch();

    if (result?.status === 'success') {
      this._notification.success({
        description: 'Compte mis à jour avec succès',
      });
    } else {
      this._notification.error({
        description: 'La mise à jour du compte a échoué. Veuillez réessayer.',
      });
    }
  }

  getPermissionRows(opId: string): TeamPermissionRow[] {
    return this._store.getPermissionRows(opId);
  }

  async openActivateUserModal(): Promise<void> {
    if (!this.canActivate()) {
      return;
    }

    const confirmed = await this._modal.open<boolean, AdminUserActivationData>({
      type: 'open',
      component: AdminUserActivationComponent,
      hideCloseButton: true,
      size: 'small',
      data: { hasAcceptedCgu: this._store.hasAcceptedCgu() },
    });

    if (confirmed) {
      await this.confirmActivateSelectedUser();
    }
  }

  private async confirmActivateSelectedUser(): Promise<void> {
    const result = await this._store.activateSelectedUser();
    if (result?.status === 'success') {
      this._notification.success({
        description: 'Compte activé avec succès',
      });
    } else {
      this._notification.error({
        description: "L'activation du compte a échoué. Veuillez réessayer.",
      });
    }
  }

  openDeleteUserModal(): void {
    this._modal
      .open({
        type: 'open',
        component: AdminUserDeletionComponent,
        hideCloseButton: true,
        size: 'small',
      })
      .then((result) => {
        if (result) {
          this.confirmDeleteSelectedUser();
        }
      });
  }

  async confirmDeleteSelectedUser(): Promise<void> {
    try {
      await this._store.deleteSelectedUser();
      this._notification.success({
        description: 'Membre supprimé avec succès',
      });
      this._navigationService.goToPreviousMainPage();
    } catch {
      this._notification.error({
        description: 'La suppression du membre a échoué. Veuillez réessayer.',
      });
    }
  }

  async deleteUserRole(roleChoice: RoleChoice) {
    const result = await this._modal.open({
      type: 'open',
      component: AdminUserRoleDeletionComponent,
      hideCloseButton: true,
      size: 'small',
    });

    if (result) {
      await this.confirmDeleteUserRole(roleChoice);
    }
  }

  private async confirmDeleteUserRole(roleChoice: RoleChoice) {
    if (!roleChoice.opId || !roleChoice.role) {
      return;
    }

    const result = await this._store.deleteSelectedUserRole(roleChoice);
    if (result?.status === 'success') {
      this._notification.success({
        description: 'Les accès à cette collectivité ont été retirés avec succès',
      });
    } else {
      this._notification.error({
        description:
          'Le retrait des accès à cette collectivité a échoué. Veuillez réessayer.',
      });
    }
  }

  beginRoleAdd(): void {
    this._store.beginRoleAdd();
  }

  cancelRoleAdd(): void {
    this._store.cancelRoleAction();
  }

  async confirmAddUserRole(organisme: OP, role: UserRole, cascadeToDescendants: boolean) {
    if (!organisme.id || !role) {
      return;
    }

    this._store.cancelRoleAction();
    const result = await this._store.addSelectedUserRole(
      organisme,
      role,
      cascadeToDescendants,
    );
    if (result?.status === 'success') {
      this._notification.success({
        description: 'Les accès à cette collectivité ont été ajoutés avec succès',
      });
    } else {
      this._notification.error({
        description:
          "L'ajout des accès à cette collectivité a échoué. Veuillez réessayer.",
      });
    }
  }

  organismeAlreadyAttached(opId: string): boolean {
    return this._store.organismeAlreadyAttached(opId);
  }
}
