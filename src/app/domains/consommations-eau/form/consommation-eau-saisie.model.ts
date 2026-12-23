export const CONSOMMATION_EAU_FIRST_YEAR = 2020;
export const FIRST_ENTRY_YEAR_COUNT = 5;

export interface ConsommationEauSaisieRow {
  annee: number | null;
  volume: string;
}

export interface ConsommationEauSaisieModel {
  firstEntry: boolean;
  rows: ConsommationEauSaisieRow[];
}

export const EMPTY_CONSOMMATION_EAU_SAISIE_MODEL: ConsommationEauSaisieModel = {
  firstEntry: true,
  rows: [],
};

export interface ConsommationEauYearOption {
  value: number;
  label: string;
  disabled: boolean;
  alreadyEntered: boolean;
}
