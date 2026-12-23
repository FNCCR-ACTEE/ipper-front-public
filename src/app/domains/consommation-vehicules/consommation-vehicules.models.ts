export interface ConsommationVehicule {
  annee: number;
  createdAt: string;
  id: string;
  opId: string;
  updatedAt: string;
  essence: EnergyConsommation;
  diesel: EnergyConsommation;
  gaz: EnergyConsommation;
  electrique: EnergyConsommation;
}

export interface EnergyConsommation {
  nombreVehicules: number;
  unit: ConsoUnit;
  valeur: number;
}

export interface ConsommationVehiculesResponse {
  items: ConsommationVehicule[];
  total: number;
}

export type ConsoUnit = 'litre' | 'kwh';

export interface ConsommationAnnuelleValue {
  id?: string;
  annee: number;
  opId: string;
  essence: EnergyConsommation;
  diesel: EnergyConsommation;
  gaz: EnergyConsommation;
  electrique: EnergyConsommation;
}

export enum VEHICULE_ENERGY {
  ESSENCE = 'essence',
  DIESEL = 'diesel',
  GNR = 'gaz',
  ELECTRIQUE = 'electrique',
  ALL = 'all',
}
