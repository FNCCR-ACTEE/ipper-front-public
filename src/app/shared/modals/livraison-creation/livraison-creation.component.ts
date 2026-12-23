import {
  Component,
  computed,
  inject,
  effect,
  ChangeDetectionStrategy,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import {
  INPUT_DATEPICKER_INVALID_DATE_ERROR,
  INPUT_DATEPICKER_INVALID_FORMAT_ERROR,
  InputDatepickerComponent,
} from '@shared/components/forms/input-datepicker/input-datepicker.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { IpperValidators } from '@shared/tools/validators';
import { parseInteger, parseDecimal } from '@shared/tools/tools';
import { ModalClose, ModalService } from '../../components/modal/modal.service';
import {
  LivraisonModalInput,
  LivraisonModalOutput,
  LivraisonFormData,
  LivraisonModalAction,
} from './livraison-form.types';

@Component({
  selector: 'ipper-livraison-creation',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FormFieldComponent,
    FieldLabelComponent,
    SelectInputComponent,
    InputComponent,
    InputDatepickerComponent,
    ErrorMessageComponent,
    ErrorMessagePipe,
    TooltipDirective,
    IconComponent,
  ],
  templateUrl: './livraison-creation.component.html',
  styleUrl: './livraison-creation.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivraisonCreationComponent {
  protected INPUT_DATEPICKER_INVALID_FORMAT_ERROR = INPUT_DATEPICKER_INVALID_FORMAT_ERROR;
  protected INPUT_DATEPICKER_INVALID_DATE_ERROR = INPUT_DATEPICKER_INVALID_DATE_ERROR;

  private readonly modalService = inject(ModalService);
  private readonly fb = inject(FormBuilder);

  protected readonly modalInput = computed(
    () => this.modalService.data() as LivraisonModalInput,
  );

  protected readonly unitOptions = computed(() => this.modalInput()?.unitOptions ?? []);

  protected readonly editMode = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    dateLivraison: this.fb.control<Date | null>(null, [Validators.required]),
    quantiteLivree: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
      IpperValidators.integer,
    ]),
    unite: ['', Validators.required],
    coutTTC: this.fb.control<number | null>(null, [
      Validators.min(0),
      IpperValidators.decimal,
      IpperValidators.maxDecimals(2),
    ]),
    stockAvantLivraison: this.fb.control<number | null>(null, [
      Validators.min(0),
      IpperValidators.decimal,
      IpperValidators.maxDecimals(2),
    ]),
  });

  constructor() {
    effect(() => {
      const input = this.modalInput();
      if (!input) return;

      if (input.defaultUnit) {
        this.form.controls.unite.setValue(input.defaultUnit);
      }

      if (input.livraison) {
        this.form.patchValue(input.livraison);
      }

      if (input.editMode) {
        this.editMode.set(true);
      }
    });
  }

  protected cancel(): void {
    this.modalService.close();
  }

  protected validate(): void {
    if (this.form.invalid) return;
    this.closeWithAction(LivraisonModalAction.Validate);
  }

  protected validateAndAdd(): void {
    if (this.form.invalid) return;
    this.closeWithAction(LivraisonModalAction.ValidateAndAdd);
    // On conserve l'unité : le contrôle peut être désactivé et non re-saisissable
    this.form.reset({ unite: this.modalInput()?.defaultUnit ?? '' });
  }

  private closeWithAction(action: LivraisonModalAction): void {
    const formValue = this.form.value;
    const data: LivraisonFormData = {
      dateLivraison: formValue.dateLivraison!,
      quantiteLivree: parseInteger(formValue.quantiteLivree),
      unite: formValue.unite!,
      coutTTC: parseDecimal(formValue.coutTTC),
      stockAvantLivraison: formValue.stockAvantLivraison
        ? parseDecimal(formValue.stockAvantLivraison)
        : null,
    };
    const output: LivraisonModalOutput = { action, data };
    const closeValue: ModalClose<LivraisonModalOutput> = {
      type: 'close',
      value: output,
    };
    this.modalService.close(closeValue);
  }
}
