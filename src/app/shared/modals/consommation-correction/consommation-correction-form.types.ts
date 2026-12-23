import { CorrectionReasonKey } from '@domains/consommations-pdl/consommation-reasons';

export interface ConsommationCorrectionModalInput {
  periodeLabel: string;
  distributor: string;
  valeurApi: number | null;
  apiUpdatedAt: string | null;
  unit: string;
  valeurPrecedente: number | null;
}

export interface ConsommationCorrectionModalOutput {
  consommation: number;
  reasonKey: CorrectionReasonKey;
}

/**
 * Modele du signal form. Les champs numeriques sont des chaines : c'est ce que
 * remonte l'input natif, et ce sur quoi operent les validateurs signal du projet.
 */
export interface ConsommationCorrectionFormModel {
  motif: CorrectionReasonKey | '';
  consommation: string;
  confirmation: boolean;
}
