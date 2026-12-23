import {
  DeclarationOpEnfantVerificationStatus,
  OrderDirection,
  VerificationStatutOption,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';

export const ALL_STATUTS_FILTER_VALUE = '';

export type StatutFilterOption =
  VerificationStatutOption | { value: typeof ALL_STATUTS_FILTER_VALUE; label: string };

export const ORDER_DIRECTION_OPTIONS: { value: OrderDirection; label: string }[] = [
  { value: 'desc', label: "Plus récentes d'abord" },
  { value: 'asc', label: "Plus anciennes d'abord" },
];

export const VERIFICATION_COLUMNS = {
  date: 'Date de confirmation',
  op: 'OP parent',
  statut: 'Statut',
  declarant: 'Déclarant',
  source: 'Source',
  nbEnfants: 'OP enfants',
  action: 'Action',
} as const;

export interface VerificationPerimetreRow extends Record<string, unknown> {
  id: string;
  opId: string;
  opNom: string;
  declarant: string;
  declaredByEmail: string;
  declaredAt: string;
  nbEnfants: number;
  sourceLabel: string;
  verificationStatus: DeclarationOpEnfantVerificationStatus;
  statut: VerificationStatutOption;
  isAVerifier: boolean;
}
