import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormRoot, submit } from '@angular/forms/signals';
import { VehiculeEnergyFormComponent } from '@features/vehicules/ui/vehicule-energy-form/vehicule-energy-form.component';
import { VehiculesFacade } from '@features/vehicules/vehicules.facade';

@Component({
  selector: 'ipper-edit-consommation-vehicule-modal',
  imports: [
    IconComponent,
    ButtonComponent,
    IconEnergyComponent,
    FormRoot,
    VehiculeEnergyFormComponent,
  ],
  templateUrl: './edit-consommation-vehicule-modal.component.html',
  styleUrl: './edit-consommation-vehicule-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditConsommationVehiculeModalComponent {
  private readonly _facade = inject(VehiculesFacade);
  protected readonly form = this._facade.consommationVehiculesForm;

  public close(): void {
    this._facade.closeSaveConsommationModal();
  }

  public onSubmit(): void {
    submit(this.form, {
      action: async () => {
        await this._facade.saveConsommation(true);
      },
    });
  }
}
