import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PdlEnergySummaryComponent } from '@shared/components/pdl/pdl-energy-summary/pdl-energy-summary.component';
import { CreatePdlFacade } from '../../create-pdl.facade';

@Component({
  selector: 'ipper-pdl-verification-result',
  imports: [
    PdlEnergySummaryComponent,
    IconComponent,
    ButtonLinkComponent,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
  ],
  templateUrl: './pdl-verification-result.component.html',
  styleUrl: './pdl-verification-result.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlVerificationResultComponent {
  private readonly facade = inject(CreatePdlFacade);

  protected readonly typeEnergieInfo = this.facade.typeEnergieSelectedInfo;
  protected readonly isEclairagePublic = this.facade.isEclairagePublic;
  protected readonly verifiedPdlIdentifier = this.facade.verifiedPdlIdentifier;
  protected readonly verificationResult = this.facade.pdlVerificationResult;

  protected resetVerification(): void {
    this.facade.clearVerifiedPdlIdentifier();
  }
}
