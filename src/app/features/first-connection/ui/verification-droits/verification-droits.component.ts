import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { TextareaInputComponent } from '@shared/components/forms/textarea-input/textarea-input.component';
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FirstConnectionTunnelFacade } from '@features/first-connection/first-connection-tunnel.facade';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { CguOptInComponent } from '../cgu-opt-in/cgu-opt-in.component';

@Component({
  selector: 'ipper-verification-droits',
  imports: [
    ReactiveFormsModule,
    SirenPipe,
    TextareaInputComponent,
    InputComponent,
    FieldLabelComponent,
    FieldDescriptionDirective,
    FormFieldComponent,
    ErrorMessageComponent,
    ErrorMessagePipe,
    CguOptInComponent,
  ],
  templateUrl: './verification-droits.component.html',
  styleUrls: ['../first-connection-shared.less', './verification-droits.component.less'],
})
export class VerificationDroitsComponent {
  private _facade = inject(FirstConnectionTunnelFacade);
  protected readonly form = this._facade.verifDroitsForm;

  constructor() {
    this._facade.hydrateVerifDroitsForm();
  }
}
