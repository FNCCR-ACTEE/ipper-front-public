import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField, FormRoot, submit } from '@angular/forms/signals';
import { VehiculeEnergyFormComponent } from '@features/vehicules/ui/vehicule-energy-form/vehicule-energy-form.component';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';

@Component({
  selector: 'ipper-add-consommation-vehicule-modal',
  imports: [
    FormFieldComponent,
    FieldLabelComponent,
    SelectInputComponent,
    FormField,
    FormRoot,
    ButtonComponent,
    IconEnergyComponent,
    VehiculeEnergyFormComponent,
  ],
  templateUrl: './add-consommation-vehicule-modal.component.html',
  styleUrl: './add-consommation-vehicule-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddConsommationVehiculeModalComponent {
  private readonly _facade = inject(VehiculesFacade);
  protected readonly form = this._facade.consommationVehiculesForm;
  protected readonly yearSelectOptions = this._facade.yearSelectOptions;

  public close(): void {
    this._facade.closeSaveConsommationModal();
  }

  public onSubmit(): void {
    submit(this.form, {
      action: async () => {
        await this._facade.saveConsommation();
      },
    });
  }
}
