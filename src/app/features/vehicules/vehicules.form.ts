import { inject, Injectable, linkedSignal } from '@angular/core';
import { applyWhen, form, required, SchemaPathRules } from '@angular/forms/signals';
import type { SchemaPath } from '@angular/forms/signals';
import {
  ConsommationVehicule,
  ConsoUnit,
  EnergyConsommation,
} from '@domains/consommation-vehicules/consommation-vehicules.models';
import { OpStore } from '@domains/op/op.store';
import {
  EnergyFormModel,
  VehiculeFormModel,
} from '@features/vehicules/vehicules.form.models';
import { VehiculesStore } from '@features/vehicules/vehicules.store';
import {
  integer,
  maxDecimals,
  minNumber,
  positiveNumber,
} from '@shared/tools/signal-validators';

function createEnergyFormModel(unit: ConsoUnit = 'litre'): EnergyFormModel {
  return { valeur: '0', unit, nombreVehicules: '0' };
}

function energyToFormModel(energy: EnergyConsommation): EnergyFormModel {
  return {
    valeur: `${energy.valeur}`,
    unit: energy.unit,
    nombreVehicules: `${energy.nombreVehicules}`,
  };
}

@Injectable()
export class VehiculesForm {
  private readonly _opStore = inject(OpStore);
  private readonly _vehiculesStore = inject(VehiculesStore);
  private readonly _opId = this._opStore.selectedOpId;

  public readonly formModel = linkedSignal<
    ConsommationVehicule | null,
    VehiculeFormModel
  >({
    source: this._vehiculesStore.selectedConsommation,
    computation: (consommation) =>
      consommation == null ? this.createEmptyFormModel() : this.toFormModel(consommation),
  });

  public readonly form = form(this.formModel, (p) => {
    this.applyEnergyFormValidation(p.essence);
    this.applyEnergyFormValidation(p.diesel);
    this.applyEnergyFormValidation(p.gaz);
    this.applyEnergyFormValidation(p.electrique);
  });

  public updateYear(year: number): void {
    this.formModel.update((m) => ({ ...m, annee: year }));
  }

  public resetForm(): void {
    this.formModel.set(this.createEmptyFormModel());
  }

  private createEmptyFormModel(): VehiculeFormModel {
    return {
      id: '',
      annee: this._vehiculesStore.emptyYears()[0] ?? null,
      opId: this._opId() ?? '',
      essence: createEnergyFormModel(),
      diesel: createEnergyFormModel(),
      gaz: createEnergyFormModel(),
      electrique: createEnergyFormModel('kwh'),
    };
  }

  private toFormModel(consommation: ConsommationVehicule): VehiculeFormModel {
    return {
      id: consommation.id,
      annee: consommation.annee,
      opId: this._opId() ?? '',
      essence: energyToFormModel(consommation.essence),
      diesel: energyToFormModel(consommation.diesel),
      gaz: energyToFormModel(consommation.gaz),
      electrique: energyToFormModel(consommation.electrique),
    };
  }

  private applyEnergyFormValidation(energy: {
    valeur: SchemaPath<string, SchemaPathRules.Supported>;
    nombreVehicules: SchemaPath<string, SchemaPathRules.Supported>;
  }): void {
    required(energy.valeur);
    required(energy.nombreVehicules);

    positiveNumber(energy.valeur);
    maxDecimals(energy.valeur, 2);

    positiveNumber(energy.nombreVehicules);
    integer(energy.nombreVehicules);

    applyWhen(
      energy.nombreVehicules,
      ({ valueOf }) => Number(valueOf(energy.valeur)) > 0,
      (fp) => minNumber(fp, 1),
    );

    applyWhen(
      energy.valeur,
      ({ valueOf }) => Number(valueOf(energy.nombreVehicules)) > 0,
      (fp) => minNumber(fp, 1),
    );
  }
}
