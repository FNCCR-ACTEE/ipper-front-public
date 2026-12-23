import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  EmptyFormValueTemplateDirective,
  ReadonlyFormValueTemplateDirective,
} from '@shared/components/forms/directives/input.directives';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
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
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { FormField } from '@angular/forms/signals';
import { getFieldOptionsForType } from '@domains/pdls/form/pdl-form.utils';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { hasError } from '@shared/tools/form.utils';

@Component({
  selector: 'ipper-details-pdl',
  imports: [
    NgTemplateOutlet,
    DetailsCardComponent,
    ButtonComponent,
    IconComponent,
    ButtonLinkComponent,
    InputComponent,
    InputDatepickerComponent,
    SwitchButtonGroupComponent,
    SwitchButtonComponent,
    BadgeComponent,
    TextareaInputComponent,
    SelectInputComponent,
    EmptyFormValueTemplateDirective,
    TooltipDirective,
    FormField,
    ErrorMessageComponent,
    ErrorMessagePipe,
    ReadonlyFormValueTemplateDirective,
  ],
  templateUrl: './details-pdl.component.html',
  styleUrl: './details-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailsPdlComponent {
  private readonly _facade = inject(PdlDetailsFacade);

  protected readonly editPdlForm = this._facade.editPdlForm;
  protected readonly isEditPdlInEditing = this._facade.isEditPdlInEditing;
  protected readonly isWaterMeter = this._facade.isWaterMeter;
  protected readonly detailOpened = this._facade.detailOpened;
  protected readonly selectedEnergy = this._facade.editPdlForm.typeEnergie().value;
  protected readonly getFieldOptionsForType = getFieldOptionsForType;
  protected readonly INPUT_DATEPICKER_INVALID_FORMAT_ERROR =
    INPUT_DATEPICKER_INVALID_FORMAT_ERROR;
  protected readonly INPUT_DATEPICKER_INVALID_DATE_ERROR =
    INPUT_DATEPICKER_INVALID_DATE_ERROR;
  protected readonly hasError = hasError;

  protected toggleDetails(): void {
    this._facade.toggleDetails();
  }

  protected enterEditMode(): void {
    this._facade.setEditMode(true);
  }

  protected leaveEditMode(): void {
    this._facade.setEditMode(false);
  }

  protected resetChanges(): void {
    this._facade.resetChanges();
  }

  protected updatePdl(): void {
    this._facade.updatePdl();
  }
}
