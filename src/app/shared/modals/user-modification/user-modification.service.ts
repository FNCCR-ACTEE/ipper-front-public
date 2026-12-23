import { inject, Injectable } from '@angular/core';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import {
  AdminUser,
  GLOBAL_ROLE_KEY,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import { BaseModalFormService } from '@shared/services/base-modal-form.service';
import { OpApiService } from '@domains/op/op.api';

export interface RoleForm {
  name: FormControl<string>;
  opId: FormControl<string>;
  role: FormControl<UserRole>;
}

export interface OpForm {
  userId: FormControl<string>;
  isActive: FormControl<boolean>;
  isPending: FormControl<boolean>;
  admin: FormControl<boolean>;
  roles: FormArray<FormGroup<RoleForm>>;
}

export interface OpFormValue {
  userId: string;
  admin: boolean;
  isActive: boolean;
  isPending: boolean;
  roles: {
    name?: string;
    opId: string;
    role: UserRole;
  }[];
}

@Injectable()
export class UserModificationService extends BaseModalFormService<OpForm, OpFormValue> {
  private _opApiService = inject(OpApiService);
  private _utilisateurStore = inject(UtilisateurStore);
  private _user!: AdminUser;
  public readonly form = new FormGroup<OpForm>({
    userId: new FormControl<string>('', { nonNullable: true }),
    isActive: new FormControl<boolean>(true, { nonNullable: true }),
    isPending: new FormControl<boolean>(false, { nonNullable: true }),
    admin: new FormControl<boolean>(false, { nonNullable: true }),
    roles: new FormArray<FormGroup<RoleForm>>([]),
  });

  /**
   * Retourne le tableau de formulaires d'organismes publics
   */
  public get rolesFormArray(): FormArray<FormGroup<RoleForm>> {
    return this.form.get('roles') as FormArray<FormGroup<RoleForm>>;
  }

  /**
   * Initialize the form with user data
   * Implementation of abstract method from BaseModalFormService
   */
  public init(): void {
    // This method should be called after setting user data via hydrateForm
    // Left empty as initialization is handled by hydrateForm
  }

  /**
   * Ajoute l'ID de l'utilisateur sélectionné au formulaire
   */
  public hydrateForm(user: AdminUser, deactivate?: boolean): void {
    if (user !== undefined) {
      this._user = user;
      // Clear existing roles before hydrating
      this.rolesFormArray.clear();
      this.form.get('userId')?.patchValue(user.id);
      const isIpperAdmin = Object.values(user.roles).some(
        (r) => r.role === USER_ROLE.IPPER_ADMIN,
      );
      this.form.get('admin')?.patchValue(isIpperAdmin);

      // Set active status based on deactivate flag
      if (deactivate === true) {
        this.form.get('isActive')?.patchValue(false);
        this.form.get('isPending')?.patchValue(false);
      } else if (deactivate === false) {
        this.form.get('isActive')?.patchValue(true);
        this.form.get('isPending')?.patchValue(false);
      } else {
        // Keep current values if no specific action
        this.form.get('isActive')?.patchValue(user.isActive);
        this.form.get('isPending')?.patchValue(user.isPending);
      }

      // Hydrate OP-scoped roles only — global role entry carries no opDetail
      Object.entries(user.roles)
        .filter(([opId, role]) => opId !== GLOBAL_ROLE_KEY && role.opDetail !== null)
        .forEach(([opId, role]) => {
          this.createOpForm(role.opDetail!.nom, opId, role.role);
        });
    }
  }

  /**
   * Récupère les informations d'un organisme public et l'ajoute au formulaire
   */
  public async addOpToForm(siren: string): Promise<void> {
    const opDetail = await this._opApiService.getOp(siren.replaceAll(' ', ''));
    this.createOpForm(opDetail.nom, opDetail.id, USER_ROLE.USER);
  }

  /**
   * Ajoute un OP au formulaire
   */
  private createOpForm(name: string, id: string, role: UserRole): void {
    this.rolesFormArray.push(
      new FormGroup<RoleForm>({
        name: new FormControl(name, {
          nonNullable: true,
        }),
        opId: new FormControl(id, {
          nonNullable: true,
        }),
        role: new FormControl(role, {
          nonNullable: true,
        }),
      }),
    );
  }

  /**
   * Supprime un organisme public du formulaire
   */
  public removeOp(index: number): void {
    this.rolesFormArray.removeAt(index);
  }

  /**
   * @deprecated Use submit() method from base class instead
   * Kept for backward compatibility
   */
  public validateUser(data: OpFormValue): void {
    this._utilisateurStore.update(data);
  }

  /**
   * Override the base submit method to use the UtilisateurStore directly
   * This maintains compatibility with the existing store pattern
   */
  public override submit(): void {
    if (this.form.valid) {
      this._utilisateurStore.update(this.form.value as OpFormValue);
    }
  }
}
