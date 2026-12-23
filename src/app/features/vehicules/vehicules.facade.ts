import { NotificationService } from '@shared/components/notification/notification.service';
import { computed, inject, Injectable } from '@angular/core';
import {
  ConsommationAnnuelleValue,
  EnergyConsommation,
  VEHICULE_ENERGY,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { AddConsommationVehiculeModalComponent } from '@features/vehicules/modals/add-consommation-vehicule-modal/add-consommation-vehicule-modal.component';
import { EditConsommationVehiculeModalComponent } from '@features/vehicules/modals/edit-consommation-vehicule-modal/edit-consommation-vehicule-modal.component';
import { VehiculesForm } from '@features/vehicules/vehicules.form';
import { VehiculesStore } from '@features/vehicules/vehicules.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { parseInputNumber } from '@shared/tools/form.utils';

@Injectable()
export class VehiculesFacade {
  private readonly _vehiculesStore = inject(VehiculesStore);
  private readonly _modal = injectModal();
  private readonly _notification = inject(NotificationService);
  private readonly _vehiculeConsommationFormService = inject(VehiculesForm);
  public readonly isAllDataFilled = this._vehiculesStore.isAllDataFilled;
  public readonly emptyYears = this._vehiculesStore.emptyYears;
  public readonly consommationVehiculesForm = this._vehiculeConsommationFormService.form;
  public readonly yearSelectOptions = this._vehiculesStore.yearSelectOptions;
  public readonly selectedEnergy = this._vehiculesStore.selectedEnergy;
  public readonly consumptionSeries = this._vehiculesStore.consumptionSeries;
  public readonly consommationsPerYearList =
    this._vehiculesStore.consommationsPerYearList;
  public readonly consommationsPerYearMap = this._vehiculesStore.consommationsPerYearMap;
  public readonly hasNoConsommations = this._vehiculesStore.hasNoConsommations;
  public readonly chartBarColor = this._vehiculesStore.chartBarColor;
  public readonly hasData = this._vehiculesStore.hasData;
  public readonly canWrite = this._vehiculesStore.canWrite;
  public readonly isLoading = this._vehiculesStore.isLoading;
  public readonly showEmptyState = computed(
    () => !this.isLoading() && this.hasNoConsommations(),
  );

  public async openAddConsommation(): Promise<void> {
    this._vehiculesStore.selectConsommationId(null);
    this._vehiculeConsommationFormService.resetForm();
    await this._modal.open({
      type: 'open',
      component: AddConsommationVehiculeModalComponent,
      title: 'Renseigner des données',
      size: 'large',
    });
  }

  public async openEditConsommation(consoId: string): Promise<void> {
    this._vehiculesStore.selectConsommationId(consoId);
    await this._modal.open({
      type: 'open',
      component: EditConsommationVehiculeModalComponent,
      title: 'Modifier des données',
      size: 'large',
    });
  }

  closeSaveConsommationModal(): void {
    this._vehiculesStore.selectConsommationId(null);
    this._modal.close();
  }

  async saveConsommation(edit: boolean = false): Promise<void> {
    const model = this._vehiculeConsommationFormService.formModel();
    const filledYear = model.annee as number;
    const method = edit ? 'editConsommation' : 'addConsommation';

    const payload: ConsommationAnnuelleValue = {
      annee: filledYear,
      opId: model.opId,
      essence: this.toEnergyPayload(model.essence),
      diesel: this.toEnergyPayload(model.diesel),
      gaz: this.toEnergyPayload(model.gaz),
      electrique: this.toEnergyPayload(model.electrique),
      id: this._vehiculesStore
        .consommationsPerYearList()
        .find((data) => data.annee === filledYear)?.id,
    };

    const response = await this._vehiculesStore[method](payload);

    if (response.status === 'success') {
      this._notification.success({
        description: `Vos consommations de véhicules pour l'année ${filledYear} a bien été enregistré.`,
      });
      this.closeSaveConsommationModal();
    }
    if (response.status === 'error') {
      this._notification.error({
        description: "Un erreur est survenue à l'enregistrement de vos consommations.",
      });
    }
  }

  public hasValueForEnergy(consommation: EnergyConsommation | undefined): boolean {
    if (consommation === undefined) {
      return false;
    }
    return consommation.nombreVehicules > 0 || consommation.valeur > 0;
  }

  public selectEnergy(energy: VEHICULE_ENERGY): void {
    this._vehiculesStore.selectEnergy(energy);
  }

  private toEnergyPayload(energy: {
    valeur: string;
    unit: string;
    nombreVehicules: string;
  }): EnergyConsommation {
    return {
      valeur: parseInputNumber(energy.valeur),
      unit: energy.unit as EnergyConsommation['unit'],
      nombreVehicules: parseInputNumber(energy.nombreVehicules),
    };
  }
}
