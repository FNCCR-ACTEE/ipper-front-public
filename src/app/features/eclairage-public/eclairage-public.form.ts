import { inject, Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ConsommationEclairagePublic } from '@domains/consommation-eclairage-public/consommation-eclairage-public.models';
import { OpStore } from '@domains/op/op.store';
import { IpperValidators } from '@shared/tools/validators';

export interface ConsommationAnnuelleForm {
  id?: FormControl<string>;
  annee: FormControl<number>;
  opId: FormControl<string>;
  nombrePointsLumineux: FormControl<number>;
  donneePointsLumineux: FormControl<number>;
}

@Injectable()
export class EclairagePublicForm {
  private readonly _opStore = inject(OpStore);
  private readonly _opId = this._opStore.selectedOpId;

  public form = new FormGroup<ConsommationAnnuelleForm>({
    annee: new FormControl(0, { nonNullable: true }),
    opId: new FormControl(this._opId() ?? '', { nonNullable: true }),
    nombrePointsLumineux: new FormControl(0, {
      nonNullable: true,
      validators: [
        Validators.required,
        IpperValidators.positiveNumber,
        IpperValidators.integer,
        Validators.min(1),
      ],
    }),
    donneePointsLumineux: new FormControl(0, {
      nonNullable: true,
      validators: [
        Validators.required,
        IpperValidators.positiveNumber,
        IpperValidators.maxDecimals(2),
        Validators.min(1),
      ],
    }),
  });

  public updateYear(year: number): void {
    this.form.controls.annee.patchValue(year);
  }

  public resetConsommations(): void {
    this.form.controls.nombrePointsLumineux.reset(0);
    this.form.controls.donneePointsLumineux.reset(0);
    this.form.removeControl('id');
  }

  public hydrate(consommation: ConsommationEclairagePublic): void {
    this.form.addControl(
      'id',
      new FormControl(consommation.id, {
        nonNullable: true,
        validators: [Validators.required],
      }),
    );
    this.form.controls.annee.patchValue(consommation.annee);
    this.form.controls.nombrePointsLumineux.patchValue(consommation.nombrePointsLumineux);
    this.form.controls.donneePointsLumineux.patchValue(consommation.donneePointsLumineux);
  }
}
