import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  viewChild,
} from '@angular/core';
import { ReadonlyFormValueTemplateDirective } from '@shared/components/forms/directives/input.directives';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormAccordeonComponent } from '@shared/components/forms/form-accordeon/form-accordeon.component';
import { FormCompletionProgressComponent } from '@shared/components/forms/form-completion-progress/form-completion-progress.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import {
  INPUT_DATEPICKER_INVALID_DATE_ERROR,
  INPUT_DATEPICKER_INVALID_FORMAT_ERROR,
  InputDatepickerComponent,
} from '@shared/components/forms/input-datepicker/input-datepicker.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { SwitchButtonGroupComponent } from '@shared/components/forms/switch-button/switch-button-group.component';
import { SwitchButtonComponent } from '@shared/components/forms/switch-button/switch-button.component';
import { TextareaInputComponent } from '@shared/components/forms/textarea-input/textarea-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { FormField } from '@angular/forms/signals';
import { getFieldOptionsForType } from '@domains/pdls/form/pdl-form.utils';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { hasError } from '@shared/tools/form.utils';
import { PdlEnergySummaryComponent } from '@shared/components/pdl/pdl-energy-summary/pdl-energy-summary.component';
import { CreatePdlFacade } from '../../create-pdl.facade';
import { PdlVerificationResultComponent } from '../pdl-verification-result/pdl-verification-result.component';

@Component({
  selector: 'ipper-pdl-creation-form',
  imports: [
    FormField,
    FormFieldComponent,
    FieldLabelComponent,
    FieldDescriptionDirective,
    InputComponent,
    InputDatepickerComponent,
    SelectInputComponent,
    SwitchButtonComponent,
    SwitchButtonGroupComponent,
    TextareaInputComponent,
    IconComponent,
    TooltipDirective,
    ErrorMessageComponent,
    ErrorMessagePipe,
    FormAccordeonComponent,
    FormCompletionProgressComponent,
    PdlVerificationResultComponent,
    ReadonlyFormValueTemplateDirective,
    PdlEnergySummaryComponent,
  ],
  templateUrl: './pdl-creation-form.component.html',
  styleUrl: './pdl-creation-form.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlCreationFormComponent {
  private readonly _facade = inject(CreatePdlFacade);

  protected readonly typeEnergieSelectedInfo = this._facade.typeEnergieSelectedInfo;
  protected readonly formHeaderTitle = this._facade.formHeaderTitle;
  protected readonly isWithPDLNumberVerification =
    this._facade.isWithPDLNumberVerification;
  protected readonly isEclairagePublic = this._facade.isEclairagePublic;
  protected readonly isWaterMeter = this._facade.isWaterMeter;

  protected readonly form = this._facade.form;
  protected readonly hasContrat = this._facade.hasContrat;
  protected readonly getFieldOptionsForType = getFieldOptionsForType;
  protected readonly hasError = hasError;
  protected readonly INPUT_DATEPICKER_INVALID_FORMAT_ERROR =
    INPUT_DATEPICKER_INVALID_FORMAT_ERROR;
  protected readonly INPUT_DATEPICKER_INVALID_DATE_ERROR =
    INPUT_DATEPICKER_INVALID_DATE_ERROR;
  protected readonly typeCode = this._facade.typeCode;
  protected readonly checkingPdlIdentifier = this._facade.checkingPdlIdentifier;
  protected readonly getPdlIdentifierInfoMesage = this._facade.getPdlIdentifierInfoMesage;
  protected readonly dateDebutMax = this._facade.dateDebutMax;
  protected readonly dateFinMin = this._facade.dateFinMin;
  protected readonly nbRequired = this._facade.nbRequired;
  protected readonly nbRequiredCompleted = this._facade.nbRequiredCompleted;
  protected readonly nbOptional = this._facade.nbOptional;
  protected readonly nbOptionalCompleted = this._facade.nbOptionalCompleted;
  protected readonly requiredIsComplete = this._facade.requiredIsComplete;
  protected readonly optionalIsComplete = this._facade.optionalIsComplete;

  private readonly _requiredAccordeon = viewChild(FormAccordeonComponent);

  constructor() {
    afterNextRender({
      write: () => {
        if (!this._facade.requiredIsComplete()) {
          this._requiredAccordeon()?.opened.set(true);
        }
      },
    });
  }
}
