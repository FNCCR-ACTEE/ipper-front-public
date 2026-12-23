import { UserRole } from '@domains/authentication/authentication.models';
import {
  DeclarationEnfant,
  JourneyType,
  OP,
  VerificationSource,
  VerifiedOp,
} from '@domains/op/op.models';

export type { JourneyType } from '@domains/op/op.models';

export interface FirstConnectionTunnelState {
  step: number;
  totalSteps: number;
  isLoading: boolean;
  op: OP | null;
  error: string | null;
  selectedRole: UserRole | null;
  journeyType: JourneyType | null;
  verificationSource: VerificationSource | null;
  sirenListToInvite: VerifiedOp[];
  sirenVerified: boolean;
  verifyingSirenIndexes: number[];
  rawSirenList: string[];
  verifDroitFormValid: boolean;
  manageDescendants: boolean | null;
  declarationEnfants: DeclarationEnfant;
  hasChildren: boolean;
  unknownPublicOpDemandeStatus: UnknownPublicOpDemandeStatus;
  unknownPublicOpOrganisme: DetectedOrganisme | null;
  pendingDemandeCreatedAt: string | null;
}

export type MailtoType =
  'private_entity' | 'public_op_external' | 'unknown_private_entity';

export interface RolePermission {
  label: string;
  allowedForMember: boolean;
}

/** Organisme affiché dans le bloc « Organisme détecté ». */
export interface DetectedOrganisme {
  nom: string;
  siren: string;
}

/** État d'affichage de l'écran « organisme public non référencé ». */
export type UnknownPublicOpDemandeStatus = 'none' | 'pending' | 'refused';

/** Résultat de la résolution de la demande de création d'un organisme public non référencé. */
export interface UnknownPublicOpDemandeResolution {
  status: UnknownPublicOpDemandeStatus;
  referencedOp: OP | null;
  organisme: DetectedOrganisme | null;
  requestedAt: string | null;
}
