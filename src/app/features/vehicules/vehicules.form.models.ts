import type { FieldTree } from '@angular/forms/signals';
import { ConsoUnit } from '@domains/consommation-vehicules/consommation-vehicules.models';

export interface EnergyFormModel {
  valeur: string;
  unit: ConsoUnit;
  nombreVehicules: string;
}

export interface VehiculeFormModel {
  id: string;
  annee: number | null;
  opId: string;
  essence: EnergyFormModel;
  diesel: EnergyFormModel;
  gaz: EnergyFormModel;
  electrique: EnergyFormModel;
}

export type EnergyFieldTree = FieldTree<EnergyFormModel>;
