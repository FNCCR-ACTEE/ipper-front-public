export enum ConsommationModalAction {
  Validate = 'validate',
  ValidateAndAdd = 'validateAndAdd',
}

export interface ConsommationFormData {
  annee: number | null;
  mois: number | null;
  consommation: number | null;
  coutTTC: number | null;
}

export interface ConsommationModalInput {
  periodReadonly?: boolean;
  consommation?: ConsommationFormData;
  /** Gaz réseau en kWh : le champ se saisit en kWh PCS. */
  pcsInput?: boolean;
}

export interface ConsommationModalOutput {
  action: ConsommationModalAction;
  data: ConsommationFormData;
}
