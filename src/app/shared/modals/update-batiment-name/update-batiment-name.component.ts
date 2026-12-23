import { Component, computed, inject } from '@angular/core';
import {
  FormControl,
  FormsModule,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { InputModule } from '@shared/components/forms/directives/input';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { IpperValidators } from '@shared/tools/validators';
import { ModalClose, ModalService } from '../../components/modal/modal.service';
import { ErrorMessagePipe } from '../../pipes/error-message.pipe';

export interface UpdateBatimentNameData {
  currentName: string;
  existingNames: string[];
}

@Component({
  selector: 'ipper-batiment-name-modification',
  imports: [
    FormsModule,
    ButtonComponent,
    FormFieldComponent,
    FieldLabelComponent,
    InputModule,
    ReactiveFormsModule,
    ErrorMessageComponent,
    ErrorMessagePipe,
  ],
  templateUrl: './update-batiment-name.component.html',
  styleUrl: './update-batiment-name.component.less',
})
export class UpdateBatimentNameComponent {
  private _modalService = inject(ModalService);
  protected readonly modalData = computed(
    () => this._modalService.data() as UpdateBatimentNameData,
  );
  protected readonly currentName = computed(() => this.modalData().currentName);
  protected readonly batimentName = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.maxLength(50),
      IpperValidators.noForbiddenSpecialChars,
      IpperValidators.uniqueBatimentName(() => this.modalData()?.existingNames ?? []),
    ],
  });

  public close(): void {
    this._modalService.close();
  }

  public validateName(): void {
    const closeValue: ModalClose<string> = {
      type: 'close',
      value: this.batimentName.value,
    };
    this._modalService.close(closeValue);
  }
}
