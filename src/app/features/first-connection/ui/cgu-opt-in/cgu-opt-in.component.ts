import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormField } from '@angular/forms/signals';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';

@Component({
  selector: 'ipper-cgu-opt-in',
  templateUrl: './cgu-opt-in.component.html',
  styleUrl: './cgu-opt-in.component.less',
  imports: [
    FormField,
    FormFieldComponent,
    FieldLabelComponent,
    CheckboxComponent,
    RouterLink,
    FieldDescriptionDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CguOptInComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly form = this._facade.cguForm;
  protected readonly checkboxId = 'cgu-opt-in-checkbox';
}
