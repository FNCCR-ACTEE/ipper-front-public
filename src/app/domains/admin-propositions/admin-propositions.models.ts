export const ADMIN_PROPOSITION_MAX_EMAILS = 10;

export interface AdminPropositionAuthor {
  nom: string | null;
  prenom: string | null;
}

export interface AdminProposition {
  email: string;
  createdAt: string;
  proposedBy: AdminPropositionAuthor | null;
}

export interface AdminPropositionsResponse {
  items: AdminProposition[];
  total: number;
}

export interface ProposeAdminPayload {
  opId: string;
  emails: string[];
}

export interface ProposeAdminResult {
  total: number;
  queued: number;
  failedEmails: string[];
}

export enum ProposeAdminStatus {
  SENT = 'sent',
  PARTIALLY_FAILED = 'partiallyFailed',
  ADMINISTRATOR_FOUND = 'administratorFound',
  REJECTED = 'rejected',
  FAILED = 'failed',
  ABORTED = 'aborted',
}

export interface ProposeAdminFailure {
  status: Exclude<
    ProposeAdminStatus,
    ProposeAdminStatus.SENT | ProposeAdminStatus.ABORTED
  >;
  emails: string[];
}

export type ProposeAdminOutcome =
  | ProposeAdminFailure
  | { status: ProposeAdminStatus.SENT; emails: string[] }
  | { status: ProposeAdminStatus.ABORTED; emails: string[] };
