import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FieldTooltipDirective } from '@shared/components/forms/field-label/field-tooltip.directive';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { RadioGroupComponent } from '@shared/components/forms/radio/radio-group.component';
import { RadioComponent } from '@shared/components/forms/radio/radio.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { AdresseSuggestionOption } from '@domains/adresses/adresses.models';
import { UsagesUtils } from '@shared/tools/usages.utils';
import { AdresseSuggestionSelectComponent } from '@shared/components/adresse-suggestion-select/adresse-suggestion-select.component';
import { RequiredFieldsLegendComponent } from '@shared/components/required-fields-legend/required-fields-legend.component';
import { HpeFormComponent } from '@shared/components/hpe-form/hpe-form.component';
import { BatimentFormModel } from '@domains/batiment/batiment.model';

@Component({
  selector: 'ipper-batiment-form',
  imports: [
    IconComponent,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    SelectInputComponent,
    RadioComponent,
    RadioGroupComponent,
    ErrorMessageComponent,
    TooltipDirective,
    RequiredFieldsLegendComponent,
    FieldTooltipDirective,
    FormField,
    HpeFormComponent,
    AdresseSuggestionSelectComponent,
  ],
  templateUrl: './batiment-form.component.html',
  styleUrl: './batiment-form.component.less',
})
export class BatimentFormComponent {
  public readonly form = input.required<FieldTree<BatimentFormModel>>();
  public readonly adresseOptions = input<AdresseSuggestionOption[]>([]);
  public readonly adresseSuggestionsEmpty = input(false);
  public readonly importAdresse = input<string | null>(null);
  protected readonly usageOptions = UsagesUtils.usageOptions;
}
