import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { ModalService } from '@shared/components/modal/modal.service';
import { getMessageError } from '@shared/tools/error-messages';

export const ADRESSE_MANUELLE_MIN_LENGTH = 3;
export const ADRESSE_MANUELLE_MAX_LENGTH = 100;

export interface SaisieAdresseManuelleData {
  adresse: string | null;
}

interface AdresseManuelleModel {
  adresse: string;
}

@Component({
  selector: 'ipper-saisie-adresse-manuelle-modal',
  imports: [
    FormField,
    ButtonDirective,
    ErrorMessageComponent,
    FieldLabelComponent,
    FormFieldComponent,
    IconComponent,
    InfoboxComponent,
    InputComponent,
  ],
  templateUrl: './saisie-adresse-manuelle-modal.component.html',
  styleUrl: './saisie-adresse-manuelle-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SaisieAdresseManuelleModalComponent {
  private readonly _modal = inject(ModalService);
  private readonly _model = signal<AdresseManuelleModel>({
    adresse: (this._modal.data() as SaisieAdresseManuelleData | undefined)?.adresse ?? '',
  });

  protected readonly adresseForm = form(this._model, (path) => {
    validate(path.adresse, ({ value }) => {
      const trimmed = value().trim();
      if (!trimmed) return { kind: 'required', message: getMessageError('ER_002') };
      if (trimmed.length < ADRESSE_MANUELLE_MIN_LENGTH) {
        return {
          kind: 'minLength',
          message: getMessageError('ER_006', { min: ADRESSE_MANUELLE_MIN_LENGTH }),
        };
      }
      if (trimmed.length > ADRESSE_MANUELLE_MAX_LENGTH) {
        return {
          kind: 'maxLength',
          message: getMessageError('ER_007', { max: ADRESSE_MANUELLE_MAX_LENGTH }),
        };
      }
      return undefined;
    });
  });

  private readonly _adresse = this.adresseForm.adresse;

  protected readonly canConfirm = computed(() => this._adresse().valid());

  protected close(): void {
    this._modal.close();
  }

  protected confirm(): void {
    const adresse = this._adresse();
    if (!adresse.valid()) {
      adresse.markAsDirty();
      return;
    }
    this._modal.close({ type: 'close', value: adresse.value().trim() });
  }
}
