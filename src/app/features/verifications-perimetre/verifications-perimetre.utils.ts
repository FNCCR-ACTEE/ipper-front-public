import {
  DECLARATION_OP_ENFANT_VERIFICATION_STATUS,
  VERIFICATION_STATUT_OPTIONS,
  VerificationPerimetre,
  VerificationPerimetreCounts,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import {
  formatDeclarant,
  getOpLabel,
  getSourceLabel,
  getVerificationStatutOption,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.utils';
import {
  ALL_STATUTS_FILTER_VALUE,
  StatutFilterOption,
  VerificationPerimetreRow,
} from './verifications-perimetre.model';

export function verificationToRow(
  verification: VerificationPerimetre,
): VerificationPerimetreRow {
  return {
    id: verification.id,
    opId: verification.opId,
    opNom: getOpLabel(verification),
    declarant: formatDeclarant(verification),
    declaredByEmail: verification.declaredByEmail ?? '',
    declaredAt: verification.declaredAt,
    nbEnfants: verification.nbEnfants,
    sourceLabel: getSourceLabel(verification.source),
    verificationStatus: verification.verificationStatus,
    statut: getVerificationStatutOption(verification.verificationStatus),
    isAVerifier:
      verification.verificationStatus ===
      DECLARATION_OP_ENFANT_VERIFICATION_STATUS.A_VERIFIER,
  };
}

export function toStatutFilterOptions(
  counts: VerificationPerimetreCounts,
): StatutFilterOption[] {
  return [
    { value: ALL_STATUTS_FILTER_VALUE, label: 'Tous les statuts' },
    ...VERIFICATION_STATUT_OPTIONS.map((option) => ({
      ...option,
      label: `${option.label} (${
        option.value === DECLARATION_OP_ENFANT_VERIFICATION_STATUS.A_VERIFIER
          ? counts.aVerifier
          : counts.verifie
      })`,
    })),
  ];
}

export function getEmptyTableMessage(isLoading: boolean, hasError: boolean): string {
  if (hasError) {
    return 'Impossible de charger les demandes de vérification.';
  }
  return isLoading
    ? 'Chargement des demandes…'
    : 'Aucune demande ne correspond à ce filtre.';
}
