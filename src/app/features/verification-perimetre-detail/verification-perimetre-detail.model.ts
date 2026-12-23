import { VerificationPerimetreEnfant } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { ObjectValues } from '@shared/tools/tools';

export type EnfantDiff = 'ajoute' | 'retire' | 'conserve';

export interface VerificationEnfantView extends VerificationPerimetreEnfant {
  label: string;
  diff: EnfantDiff;
}

export const ENFANT_NON_REFERENCE_LABEL = 'SIREN non référencé';

export const PERIMETRE_KINDS = { CONFIRME: 'confirme', PRECEDENT: 'precedent' } as const;
export type PerimetreKind = ObjectValues<typeof PERIMETRE_KINDS>;

export const PERIMETRE_EXPORT_HEADERS = ['SIREN', 'Nom'] as const;
export const PERIMETRE_EXPORT_FILE_PREFIXES: Record<PerimetreKind, string> = {
  confirme: 'perimetre-confirme',
  precedent: 'perimetre-precedent',
};
export const PERIMETRE_COPIE_LABEL = 'Périmètre copié dans le presse-papiers';
export const PERIMETRE_COPIE_ERROR_LABEL = 'La copie du périmètre a échoué.';
