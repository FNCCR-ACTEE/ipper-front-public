import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  correctionReasonOptions,
  CorrectionReasonKey,
} from '@domains/consommations-pdl/consommation-reasons';
import { RequiredFieldsLegendComponent } from '@shared/components/required-fields-legend/required-fields-legend.component';
import { ConsommationVolumePipe } from '@shared/pipes/consommation.pipe';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { hasError, parseInputNumber } from '@shared/tools/form.utils';
import { maxDecimals, positiveNumber } from '@shared/tools/signal-validators';
import { formatShortDate } from '@shared/tools/tools';
import {
  ConsommationCorrectionFormModel,
  ConsommationCorrectionModalInput,
  ConsommationCorrectionModalOutput,
} from './consommation-correction-form.types';
import { ModalClose, ModalService } from '../../components/modal/modal.service';

const EMPTY_INPUT: ConsommationCorrectionModalInput = {
  periodeLabel: '',
  distributor: '',
  valeurApi: null,
  apiUpdatedAt: null,
  unit: '',
  valeurPrecedente: null,
};

@Component({
  selector: 'ipper-consommation-correction',
  imports: [
    ButtonDirective,
    CheckboxComponent,
    ConsommationVolumePipe,
    ErrorMessageComponent,
    ErrorMessagePipe,
    FieldLabelComponent,
    FormField,
    FormFieldComponent,
    IconComponent,
    InputComponent,
    RequiredFieldsLegendComponent,
    SelectInputComponent,
  ],
  templateUrl: './consommation-correction.component.html',
  styleUrl: './consommation-correction.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationCorrectionComponent {
  private readonly _modalService = inject(ModalService);

  protected readonly input = computed(
    () => (this._modalService.data() as ConsommationCorrectionModalInput) ?? EMPTY_INPUT,
  );

  protected readonly model = signal<ConsommationCorrectionFormModel>({
    motif: '',
    consommation: this.input().valeurPrecedente?.toString() ?? '',
    confirmation: false,
  });

  protected readonly form = form(this.model, (path) => {
    required(path.motif);
    required(path.consommation);
    positiveNumber(path.consommation);
    maxDecimals(path.consommation, 2);
    // `required` traite `false` comme vide, ce qui est exactement le comportement
    // voulu pour une case de confirmation : decocher doit invalider le formulaire.
    // (`booleanRequired` existe pour le cas inverse, ou `false` est une reponse.)
    required(path.confirmation);
  });

  protected readonly motifOptions = computed(() =>
    correctionReasonOptions(this.input().distributor),
  );

  protected readonly importDateLabel = computed(() => {
    const date = formatShortDate(this.input().apiUpdatedAt);
    return date ? `importé le ${date}` : 'date d’import inconnue';
  });

  protected readonly valeurManuelle = computed(() => {
    const saisie = this.form.consommation().value();
    if (saisie === '' || this.form.consommation().invalid()) {
      return null;
    }
    return parseInputNumber(saisie);
  });

  protected readonly hasError = hasError;

  protected cancel(): void {
    this._modalService.close();
  }

  protected async validate(): Promise<void> {
    await submit(this.form, async () => {
      const output: ConsommationCorrectionModalOutput = {
        consommation: parseInputNumber(this.form.consommation().value()),
        reasonKey: this.form.motif().value() as CorrectionReasonKey,
      };
      const closeValue: ModalClose<ConsommationCorrectionModalOutput> = {
        type: 'close',
        value: output,
      };
      this._modalService.close(closeValue);
    });
  }
}
