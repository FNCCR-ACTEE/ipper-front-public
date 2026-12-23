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
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { RequiredFieldsLegendComponent } from '@shared/components/required-fields-legend/required-fields-legend.component';
import { IpperValidators } from '@shared/tools/validators';
import { parseDecimal } from '@shared/tools/tools';
import {
  consommationPdlYearOptions,
  MONTH_OPTIONS,
} from '@domains/consommations-pdl/consommations-pdl.utils';
import {
  ConsommationModalInput,
  ConsommationModalOutput,
  ConsommationFormData,
  ConsommationModalAction,
} from './consommation-creation-form.types';
import { ModalClose, ModalService } from '../../components/modal/modal.service';

@Component({
  selector: 'ipper-consommation-creation',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    SelectInputComponent,
    ErrorMessageComponent,
    ErrorMessagePipe,
    RequiredFieldsLegendComponent,
    InfoboxComponent,
    IconComponent,
  ],
  templateUrl: './consommation-creation.component.html',
  styleUrl: './consommation-creation.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationCreationComponent {
  private readonly modalService = inject(ModalService);
  private readonly fb = inject(FormBuilder);

  protected readonly modalInput = computed(
    () => this.modalService.data() as ConsommationModalInput,
  );

  protected readonly yearOptions = consommationPdlYearOptions();
  protected readonly monthOptions = MONTH_OPTIONS;
  protected readonly periodReadonly = signal(false);
  protected readonly pcsInput = computed(() => this.modalInput()?.pcsInput === true);
  protected readonly consommationLabel = computed(() =>
    this.pcsInput() ? 'Consommation (kWh PCS)' : 'Consommation (kWh)',
  );

  protected readonly form = this.fb.nonNullable.group(
    {
      annee: this.fb.control<number | null>(null, [Validators.required]),
      mois: this.fb.control<number | null>(null, [Validators.required]),
      consommation: this.fb.control<number | null>(null, [
        Validators.required,
        Validators.min(0),
        IpperValidators.decimal,
        IpperValidators.maxDecimals(2),
      ]),
      coutTTC: this.fb.control<number | null>(null, [
        Validators.min(0),
        IpperValidators.decimal,
        IpperValidators.maxDecimals(2),
      ]),
    },
    { validators: [IpperValidators.futurePeriod()] },
  );

  constructor() {
    effect(() => {
      const input = this.modalInput();
      if (!input) return;

      if (input.periodReadonly) {
        this.periodReadonly.set(true);
      }

      if (input.consommation) {
        this.form.patchValue(input.consommation);
      }
    });
  }

  protected cancel(): void {
    this.modalService.close();
  }

  protected validate(): void {
    this.closeWithAction(ConsommationModalAction.Validate);
  }

  protected validateAndAdd(): void {
    this.closeWithAction(ConsommationModalAction.ValidateAndAdd);
  }

  private closeWithAction(action: ConsommationModalAction): void {
    if (this.form.invalid) return;
    const formValue = this.form.value;
    const data: ConsommationFormData = {
      annee: formValue.annee ?? null,
      mois: formValue.mois ?? null,
      consommation: parseDecimal(formValue.consommation),
      coutTTC: parseDecimal(formValue.coutTTC),
    };
    const output: ConsommationModalOutput = { action, data };
    const closeValue: ModalClose<ConsommationModalOutput> = {
      type: 'close',
      value: output,
    };
    this.modalService.close(closeValue);
  }
}
