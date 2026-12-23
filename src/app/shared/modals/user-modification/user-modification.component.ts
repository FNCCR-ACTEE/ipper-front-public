import { ChangeDetectorRef, Component, effect, inject } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import {
  OpFormValue,
  RoleForm,
  UserModificationService,
} from './user-modification.service';
import { sirenValidator } from '../../tools/validators';
import { ModalService } from '../../components/modal/modal.service';

@Component({
  selector: 'ipper-user-modification',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    IconComponent,
    InputComponent,
    CheckboxComponent,
    FieldLabelComponent,
  ],
  providers: [UserModificationService],
  templateUrl: './user-modification.component.html',
  styleUrl: './user-modification.component.less',
})
export class UserModificationComponent {
  private _store = inject(UtilisateurStore);
  private _service = inject(UserModificationService);
  private _detectorRef = inject(ChangeDetectorRef);
  private _modalService = inject(ModalService);
  public selectedUser = this._store.selectedUser;
  public siren = new FormControl('', [sirenValidator]);
  public opForm = this._service.form;
  public addOp: boolean = false;

  constructor() {
    // En attente signal forms. Autre solution : faire un Signal<FormGroup>
    effect(() => {
      const selectedUser = this.selectedUser();
      if (selectedUser) {
        const modalData = this._modalService.data() as
          { deactivate?: boolean } | undefined;
        this._service.hydrateForm(selectedUser, modalData?.deactivate);
      }
    });
  }

  /**
   * Retourne la list de formulaires d'organismes publics
   */
  public get rolesFormArray(): FormArray<FormGroup<RoleForm>> {
    return this.opForm.get('roles') as FormArray<FormGroup<RoleForm>>;
  }

  /**
   * Ajoute un organisme public au formulaire
   */
  public setOp(): void {
    if (this.siren.valid && this.siren.value !== null) {
      this._service.addOpToForm(this.siren.value);
      this.addOp = false;
      this.siren.reset();
    }
  }

  /**
   * Enlève un organisme public du formulaire
   */
  public deleteOp(index: number): void {
    this._service.removeOp(index);
    this._detectorRef.detectChanges();
  }

  /**
   * Affiche le champ de recherche des organismes publics
   */
  public showSearch(): void {
    this.addOp = true;
  }

  /**
   * Ferme la modale
   */
  public close(): void {
    this._modalService.close();
  }

  /**
   * Valide et soumet le formulaire
   */
  public validateUser(): void {
    if (this.opForm.valid) {
      this._service.validateUser(this.opForm.value as OpFormValue);
    }
  }
}
