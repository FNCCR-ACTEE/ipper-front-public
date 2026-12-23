import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { TextareaInputComponent } from '@shared/components/forms/textarea-input/textarea-input.component';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';
import { SirenPipe } from '@shared/pipes/siren.pipe';

export interface RefusDemandeModalData {
  collectivite: string;
  siren: string;
  email: string | undefined;
}

@Component({
  selector: 'ipper-refus-demande-modal',
  imports: [
    ButtonDirective,
    FieldDescriptionDirective,
    FieldLabelComponent,
    FormFieldComponent,
    TextareaInputComponent,
    SirenPipe,
  ],
  templateUrl: './refus-demande-modal.component.html',
  styleUrl: './refus-demande-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefusDemandeModalComponent {
  private readonly _modal = inject(ModalService);

  protected readonly data = this._modal.data() as RefusDemandeModalData;
  protected readonly motif = signal('');
  protected readonly canConfirm = computed(() => this.motif().trim().length > 0);

  protected close(): void {
    this._modal.close();
  }

  protected confirm(): void {
    if (!this.canConfirm()) {
      return;
    }
    const closeValue: ModalClose<string> = {
      type: 'close',
      value: this.motif().trim(),
    };
    this._modal.close(closeValue);
  }
}
