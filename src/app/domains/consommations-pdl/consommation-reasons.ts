import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import {
  CONSOMMATION_REASON,
  CONSOMMATION_SOURCE,
  ConsommationReason,
  ConsommationSource,
} from './consommations-pdl-types';

/**
 * Tous les motifs ont un libelle, sauf `autre` dont le libelle est porte par
 * `motifPrecision`. Ce type rend l'exhaustivite de REASON_LABEL verifiable a la
 * compilation : un motif ajoute a l'enum sans son libelle ne compile pas.
 */
export type ReasonLabelKey = Exclude<
  ConsommationReason,
  typeof CONSOMMATION_REASON.OTHER
>;

export const REASON_LABEL: Record<ReasonLabelKey, (distributor: string) => string> = {
  [CONSOMMATION_REASON.METER_ERROR]: (distributor) => `Valeur ${distributor} erronée`,
  [CONSOMMATION_REASON.FAULTY_METER]: () => 'Compteur défaillant',
  [CONSOMMATION_REASON.REPLACED_METER]: () => 'Compteur remplacé/changé',
  [CONSOMMATION_REASON.PHYSICAL_READING_GAP]: () => 'Écart avec relevé physique',
  [CONSOMMATION_REASON.HISTORY_INCONSISTENCY]: () => "Incohérence avec l'historique",
  [CONSOMMATION_REASON.MANUAL_ENTRY_SELECTED]: () => 'Saisie manuelle sélectionnée',
  [CONSOMMATION_REASON.TELEMETRY_SELECTED]: (distributor) =>
    `Télérelevé ${distributor} retenu`,
};

export const RESOLUTION_REASON: Record<ConsommationSource, ConsommationReason> = {
  [CONSOMMATION_SOURCE.MANUAL]: CONSOMMATION_REASON.MANUAL_ENTRY_SELECTED,
  [CONSOMMATION_SOURCE.API]: CONSOMMATION_REASON.TELEMETRY_SELECTED,
};

export const CORRECTION_REASON_KEYS = [
  CONSOMMATION_REASON.METER_ERROR,
  CONSOMMATION_REASON.FAULTY_METER,
  CONSOMMATION_REASON.REPLACED_METER,
  CONSOMMATION_REASON.PHYSICAL_READING_GAP,
  CONSOMMATION_REASON.HISTORY_INCONSISTENCY,
] as const;

export type CorrectionReasonKey = (typeof CORRECTION_REASON_KEYS)[number];

export function correctionReasonLabel(
  key: CorrectionReasonKey,
  distributor: string,
): string {
  return REASON_LABEL[key](distributor);
}

export function correctionReasonOptions(distributor: string): SelectOption[] {
  return CORRECTION_REASON_KEYS.map((key) => ({
    label: correctionReasonLabel(key, distributor),
    value: key,
  }));
}
