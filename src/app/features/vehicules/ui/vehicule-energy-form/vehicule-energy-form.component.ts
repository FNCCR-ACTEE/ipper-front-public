import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Component, computed, input } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { EnergyFieldTree } from '@features/vehicules/vehicules.form.models';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { hasError } from '@shared/tools/form.utils';

@Component({
  selector: 'ipper-vehicule-energy-form',
  imports: [
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    FormField,
    ErrorMessagePipe,
    ErrorMessageComponent,
    IconComponent,
    TooltipDirective,
  ],
  templateUrl: './vehicule-energy-form.component.html',
  styleUrl: './vehicule-energy-form.component.less',
})
export class VehiculeEnergyFormComponent {
  public readonly form = input.required<EnergyFieldTree>();
  public readonly energy = input<string>('essence');
  protected readonly energyGroupAriaLabel = computed(() => {
    const key = this.energy();
    const labels: Record<string, string> = {
      essence: 'Essence',
      diesel: 'Diesel',
      gnr: 'Gaz non routier',
      electrique: 'Électrique',
    };
    return labels[key] ?? key;
  });
  public unit = computed(() => {
    const unit = this.form().unit().value();
    return unit === 'kwh' ? 'kWh/an' : 'L/an';
  });
  protected readonly tooltipContent = computed(() => {
    const energy = this.energy();
    return energy !== 'electrique'
      ? 'Consommation annuelle en L'
      : 'Consommation annuelle en kWh';
  });

  protected readonly hasError = hasError;
}
