import { Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import { ModalService } from '../../components/modal/modal.service';

@Component({
  selector: 'ipper-user-deletion',
  imports: [ButtonComponent],
  templateUrl: './user-deletion.component.html',
  styleUrl: './user-deletion.component.less',
})
export class UserDeletionComponent {
  private _store = inject(UtilisateurStore);
  private _modal = inject(ModalService);
  public selectedUser = this._store.selectedUser;

  public close(): void {
    this._modal.close();
  }

  public deleteUser(): void {
    const selectedUser = this.selectedUser();
    if (selectedUser !== null) {
      this._store.delete(selectedUser.id);
    }
  }
}
