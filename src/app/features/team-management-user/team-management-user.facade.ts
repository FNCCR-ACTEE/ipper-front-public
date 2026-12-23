import { inject, Injectable } from '@angular/core';
import { UserRole } from '@domains/authentication/authentication.models';
import { NotificationService } from '@shared/components/notification/notification.service';
import { injectModal } from '@shared/components/modal/modal.service';
import { NavigationService } from '@core/navigation/navigation.service';
import { RevoquerUtilisateurComponent } from './modals/revoquer-utilisateur/revoquer-utilisateur.component';
import { TeamManagementUserStore } from './team-management-user.store';

@Injectable()
export class TeamManagementUserFacade {
  private readonly _store = inject(TeamManagementUserStore);
  private readonly _notification = inject(NotificationService);
  private readonly _navigation = inject(NavigationService);
  private readonly _modal = injectModal();

  readonly selectedUser = this._store.selectedUser;
  readonly selectedUserDetail = this._store.selectedUserDetail;
  readonly selectedUserRoleForOp = this._store.selectedUserRoleForOp;
  readonly isAdminRole = this._store.isAdminRole;
  readonly roleOptions = this._store.roleOptions;
  readonly selectedOp = this._store.selectedOp;
  readonly selectedOpId = this._store.selectedOpId;
  readonly userInitials = this._store.userInitials;
  readonly selectedCollectivite = this._store.selectedCollectivite;
  readonly hasChildren = this._store.hasChildren;
  readonly collectiviteEnfants = this._store.collectiviteEnfants;
  readonly permissionRows = this._store.permissionRows;
  readonly selectedRole = this._store.selectedRole;
  readonly canWrite = this._store.canWrite;
  readonly canDelete = this._store.canDelete;
  readonly isCurrentUser = this._store.isCurrentUser;
  isRoleEditMode = this._store.isRoleEditMode;

  setSelectedUserId(userId: string): void {
    this._store.setSelectedUserId(userId);
  }

  setSelectedRole(role: UserRole | null): void {
    this._store.setSelectedRole(role);
  }

  setIsRoleEditMode(isRoleEditMode: boolean): void {
    this._store.setIsRoleEditMode(isRoleEditMode);
  }

  openRevoquerUtilisateurModal(): void {
    const selectedUser = this.selectedUserDetail();
    const selectedOp = this.selectedOp();
    this._modal.open({
      type: 'open',
      component: RevoquerUtilisateurComponent,
      title: `Révoquer l’accès de ${selectedUser?.prenom} ${selectedUser?.nom} à ${selectedOp?.nom} ?`,
    });
  }

  closeRevoquerUtilisateurModal(): void {
    this._modal.close();
  }

  async confirmRevocation(): Promise<void> {
    const opDetail = this.selectedOp();
    const userDetail = this.selectedUserDetail();
    const revoqueResponse = await this._store.revoqueAccess();
    if (revoqueResponse.status === 'success') {
      this._navigation.goToPreviousMainPage();
      this._notification.success({
        description: `L’accès de ${userDetail?.prenom} ${userDetail?.nom} à ${opDetail?.nom} a été révoqué avec succès`,
      });
      this._modal.close();
    }
  }

  async onSaveRoles(): Promise<void> {
    const update = await this._store.updateUserRole();
    if (update !== null && update.status === 'success') {
      this._notification.success({
        description: 'Compte mis à jour avec succès',
      });
    } else {
      this._notification.error({
        description:
          "La mise à jour du rôle a échoué. Vous n'avez peut-être pas les droits nécessaires sur cette collectivité.",
      });
    }
  }
}
