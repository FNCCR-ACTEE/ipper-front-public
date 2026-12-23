import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PdlEnergySummaryComponent } from '@shared/components/pdl/pdl-energy-summary/pdl-energy-summary.component';
import { CreatePdlFacade } from '../../create-pdl.facade';

@Component({
  selector: 'ipper-pdl-identifier-check-form',
  imports: [
    FormField,
    FormRoot,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    ButtonComponent,
    ErrorMessageComponent,
    IconComponent,
    PdlEnergySummaryComponent,
  ],
  templateUrl: './pdl-identifier-check-form.component.html',
  styleUrl: './pdl-identifier-check-form.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlIdentifierCheckFormComponent {
  private readonly facade = inject(CreatePdlFacade);
  protected readonly typeEnergieInfo = this.facade.typeEnergieSelectedInfo;
  protected readonly isEclairagePublic = this.facade.isEclairagePublic;
  protected readonly form = this.facade.checkForm;
  protected readonly pdlIdentifierNotFound = this.facade.pdlIdentifierNotFound;
  protected readonly verificationResult = this.facade.pdlVerificationResult;

  protected async onVerify(): Promise<void> {
    const value = this.form.pdlIdentifier().value();
    if (!value) return;
    await this.facade.verifyPdlIdentifier(value);
  }
}
