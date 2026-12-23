import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';

export enum LivraisonModalAction {
  Validate = 'validate',
  ValidateAndAdd = 'validateAndAdd',
}

export interface LivraisonFormData {
  dateLivraison: Date | null;
  quantiteLivree: number | null;
  unite: string;
  coutTTC: number | null;
  stockAvantLivraison?: number | null;
}

export interface LivraisonModalInput {
  typeEnergie: string;
  defaultUnit: string;
  unitOptions: SelectOption[];
  livraison?: LivraisonFormData;
  editMode?: boolean;
}

export interface LivraisonModalOutput {
  action: LivraisonModalAction;
  data: LivraisonFormData;
}
