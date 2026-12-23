import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { getMessageError } from '@shared/tools/error-messages';
import { SaisieConsommationEauFacade } from '../../saisie-consommation-eau.facade';

@Component({
  selector: 'ipper-saisie-consommation-eau-modal',
  imports: [
    FormRoot,
    FormField,
    ButtonDirective,
    ErrorMessageComponent,
    FieldLabelComponent,
    InputComponent,
    SelectInputComponent,
    IconComponent,
    SpinnerComponent,
  ],
  templateUrl: './saisie-consommation-eau-modal.component.html',
  styleUrl: './saisie-consommation-eau-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SaisieConsommationEauModalComponent {
  private readonly _facade = inject(SaisieConsommationEauFacade);

  protected readonly form = this._facade.form;
  protected readonly isReady = this._facade.isReady;
  protected readonly isFirstEntry = this._facade.isFirstEntry;
  protected readonly allYearsEntered = this._facade.allYearsEntered;
  protected readonly canAddRow = this._facade.canAddRow;
  protected readonly canRemoveRow = this._facade.canRemoveRow;
  protected readonly yearOptions = this._facade.yearOptions;
  protected readonly hasHistoryError = this._facade.hasHistoryError;
  protected readonly isSaving = this._facade.isSaving;
  protected readonly loadingErrorMessage = getMessageError('ER_005');

  protected addRow(): void {
    this._facade.addRow();
  }

  protected removeRow(index: number): void {
    this._facade.removeRow(index);
  }

  protected cancel(): void {
    this._facade.cancel();
  }

  protected save(): void {
    void this._facade.save();
  }
}
