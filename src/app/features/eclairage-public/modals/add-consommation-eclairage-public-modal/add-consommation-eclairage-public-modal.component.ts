import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';

const TOOLTIP_CONSOMMATION_KWH =
  "Consommation annuelle d'électricité pour l'éclairage public, en KWh.";

@Component({
  selector: 'ipper-add-consommation-eclairage-public-modal',
  imports: [
    FormFieldComponent,
    FieldLabelComponent,
    SelectInputComponent,
    InputComponent,
    ReactiveFormsModule,
    ButtonComponent,
    IconComponent,
    TooltipDirective,
    ErrorMessageComponent,
    ErrorMessagePipe,
  ],
  templateUrl: './add-consommation-eclairage-public-modal.component.html',
  styleUrl: './add-consommation-eclairage-public-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddConsommationEclairagePublicModalComponent {
  private readonly _facade = inject(EclairagePublicFacade);
  protected readonly form = this._facade.consommationEclairagePublicForm;
  protected readonly yearSelectOptions = this._facade.yearSelectOptions;
  protected readonly tooltipConsommationKwh = TOOLTIP_CONSOMMATION_KWH;

  public close(): void {
    this._facade.closeSaveConsommationModal();
  }

  public validate(): void {
    this._facade.saveConsommation();
  }
}
