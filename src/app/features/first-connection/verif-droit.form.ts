import { computed, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { DemandeAccesPayload, OP } from '@domains/op/op.models';
import { IpperValidators } from '@shared/tools/validators';
import { startWith } from 'rxjs';

type InviteForm = {
  [K in keyof DemandeAccesPayload]: FormControl<DemandeAccesPayload[K]>;
};

@Injectable()
export class VerifDroitsFormService {
  public form: FormArray<FormGroup<InviteForm>> = new FormArray<FormGroup<InviteForm>>(
    [],
  );
  private readonly _formStatus = toSignal(
    this.form.statusChanges.pipe(startWith(this.form.status)),
  );
  public isValid = computed(() => {
    const formStatus = this._formStatus();
    return formStatus === 'VALID';
  });

  /**
   * Aligne le formulaire sur la liste des collectivités confirmées. Le service vit aussi
   * longtemps que la page : une collectivité déjà présente garde ses saisies, une
   * collectivité retirée disparaît, une nouvelle arrive avec des champs vides, et
   * une collectivité en double n'a qu'un bloc.
   */
  public hydrate(opList: OP[]): void {
    const existing = new Map(
      this.form.controls.map((group) => [group.controls.opId.value, group]),
    );
    // Un seul bloc par collectivité, même si elle figure plusieurs fois dans la liste.
    const uniqueOps = [...new Map(opList.map((op) => [op.id, op])).values()];
    this.form.clear();
    uniqueOps.forEach((op) => this.form.push(existing.get(op.id) ?? this._buildGroup(op)));
  }

  private _buildGroup(op: OP): FormGroup<InviteForm> {
    return new FormGroup<InviteForm>({
      contactPrenom: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, IpperValidators.notBlank],
      }),
      contactNom: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, IpperValidators.notBlank],
      }),
      contactEmail: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      justification: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(1000)],
      }),
      opId: new FormControl(op.id, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      opName: new FormControl(op.nom, {
        nonNullable: true,
        validators: [Validators.required],
      }),
    });
  }
}
