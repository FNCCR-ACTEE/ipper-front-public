import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { AdresseSuggestionOption } from '@domains/adresses/adresses.models';
import { SiteFormModel } from '@domains/sites/site-creation.models';
import { UsagesUtils } from '@shared/tools/usages.utils';
import { AdresseSuggestionSelectComponent } from '@shared/components/adresse-suggestion-select/adresse-suggestion-select.component';
import { RequiredFieldsLegendComponent } from '@shared/components/required-fields-legend/required-fields-legend.component';

@Component({
  selector: 'ipper-identification-site',
  imports: [
    IconComponent,
    InfoboxComponent,
    ButtonLinkComponent,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    SelectInputComponent,
    ErrorMessageComponent,
    RequiredFieldsLegendComponent,
    AdresseSuggestionSelectComponent,
    FormField,
  ],
  templateUrl: './identification-site.component.html',
  styleUrl: './identification-site.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentificationSiteComponent {
  readonly form = input.required<FieldTree<SiteFormModel>>();
  readonly adresseOptions = input.required<AdresseSuggestionOption[]>();
  readonly adresseSuggestionsEmpty = input(false, { transform: booleanAttribute });
  /** L'adresse principale a été vidée suite aux modifications et doit être resélectionnée. */
  readonly adresseUpdateRequired = input(false, { transform: booleanAttribute });

  readonly goBack = output();

  protected readonly usageOptions = UsagesUtils.usageOptions;
  protected readonly parcelles = computed(() => this.form().parcelles().value());

  /**
   * Renvoit à l'étape "définition des parcelles"
   */
  public gotToDefinitonParcelles(): void {
    this.goBack.emit();
  }
}
