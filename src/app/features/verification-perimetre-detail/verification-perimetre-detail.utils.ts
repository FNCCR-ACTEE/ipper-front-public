import { VerificationPerimetreEnfant } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { buildExportFileName } from '@shared/tools/export.utils';
import {
  ENFANT_NON_REFERENCE_LABEL,
  EnfantDiff,
  PERIMETRE_EXPORT_FILE_PREFIXES,
  PERIMETRE_EXPORT_HEADERS,
  PerimetreKind,
  VerificationEnfantView,
} from './verification-perimetre-detail.model';

export function toEnfantViews(
  enfants: VerificationPerimetreEnfant[],
  others: VerificationPerimetreEnfant[],
  diffWhenAbsent: EnfantDiff,
): VerificationEnfantView[] {
  const otherSirens = new Set(others.map((enfant) => enfant.siren));
  return enfants
    .map((enfant) => ({
      ...enfant,
      label: enfant.nom ?? ENFANT_NON_REFERENCE_LABEL,
      diff: otherSirens.has(enfant.siren) ? ('conserve' as const) : diffWhenAbsent,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'));
}

export function formatCollectivitesLabel(count: number, qualifier: string): string {
  const plural = count > 1 ? 's' : '';
  return `${count} collectivité${plural} ${qualifier}${plural}`;
}

/** SIREN brut (sans espaces) en première colonne pour pouvoir être réimporté tel quel. */
export function perimetreToRows(enfants: VerificationEnfantView[]): string[][] {
  return [
    [...PERIMETRE_EXPORT_HEADERS],
    ...enfants.map((enfant) => [enfant.siren, enfant.nom ?? '']),
  ];
}

export function buildPerimetreFileName(
  kind: PerimetreKind,
  opId: string,
  date = new Date(),
): string {
  return buildExportFileName(
    `${PERIMETRE_EXPORT_FILE_PREFIXES[kind]}_${opId}`,
    'csv',
    date,
  );
}
