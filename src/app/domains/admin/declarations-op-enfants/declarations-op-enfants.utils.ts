import { ApiBaseService, ApiErrorDetail } from '@core/services/api-base.service';
import {
  DECLARATION_OP_ENFANT_SOURCE_LABELS,
  DeclarationOpEnfantSource,
  DeclarationOpEnfantVerificationStatus,
  VERIFICATION_STATUT_OPTIONS,
  VERIFIER_ERROR_LABEL,
  VerificationPerimetre,
  VerificationStatutOption,
} from './declarations-op-enfants.models';

export function formatDeclarant(
  verification: Pick<
    VerificationPerimetre,
    'declaredByNom' | 'declaredByPrenom' | 'declaredByEmail'
  >,
): string {
  const fullName = [verification.declaredByNom, verification.declaredByPrenom]
    .filter((part) => !!part)
    .join(' ');
  return fullName || verification.declaredByEmail || '-';
}

export function getOpLabel(
  verification: Pick<VerificationPerimetre, 'opNom' | 'opId'>,
): string {
  return verification.opNom ?? verification.opId;
}

export function getSourceLabel(source: DeclarationOpEnfantSource): string {
  return DECLARATION_OP_ENFANT_SOURCE_LABELS[source] ?? source;
}

export function getVerificationStatutOption(
  statut: DeclarationOpEnfantVerificationStatus,
): VerificationStatutOption {
  return (
    VERIFICATION_STATUT_OPTIONS.find((option) => option.value === statut) ??
    VERIFICATION_STATUT_OPTIONS[0]
  );
}

export function verifierSuccessNotification(opLabel: string): {
  label: string;
  description: string;
} {
  return {
    label: 'Demande vérifiée',
    description: `Le périmètre de ${opLabel} a été marqué comme vérifié.`,
  };
}

export function verifierErrorNotification(error: unknown): {
  label: string;
  description: string | undefined;
} {
  return { label: VERIFIER_ERROR_LABEL, description: verifierErrorDescription(error) };
}

function verifierErrorDescription(error: unknown): string | undefined {
  if (ApiBaseService.isHttpError<ApiErrorDetail>(error, 403)) {
    return "Vous n'avez pas les droits pour vérifier une demande.";
  }
  if (ApiBaseService.isHttpError<ApiErrorDetail>(error, 400)) {
    return 'Cette demande a déjà été vérifiée.';
  }
  if (ApiBaseService.isHttpError<ApiErrorDetail>(error)) {
    const message = error.error?.message;
    return typeof message === 'string' && message ? message : undefined;
  }
  return undefined;
}
