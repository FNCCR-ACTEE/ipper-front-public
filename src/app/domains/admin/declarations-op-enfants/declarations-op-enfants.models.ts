import { ObjectValues } from '@shared/tools/tools';
import type { ControleFichier } from '@domains/declarations-perimetre/declarations-perimetre.models';

/**
 * Modèles de l'import hors plateforme d'un fichier de SIREN (IS-2005).
 *
 * Le fichier reçu par email (boîte support / CSM) est importé par l'équipe
 * IPPER pour le compte d'un OP parent : les SIREN retenus remplacent tout le
 * périmètre de l'OP.
 */
export {
  DECLARATION_FICHIER_EXTENSIONS,
  DECLARATION_FICHIER_MAX_LABEL,
  DECLARATION_FICHIER_MAX_OCTETS,
  DECLARATION_OP_ENFANT_MOTIF,
  DECLARATION_OP_ENFANT_MOTIF_LABELS,
} from '@domains/declarations-perimetre/declarations-perimetre.models';
export type {
  ControleFichier,
  DeclarationOpEnfantMotif,
  LigneIgnoree,
  LigneRetenue,
} from '@domains/declarations-perimetre/declarations-perimetre.models';

export type DeclarationOpEnfantSource =
  'banatic' | 'import_utilisateur' | 'import_ipper_hors_plateforme';

export type DeclarationOpEnfantStatus = 'pending' | 'accepted' | 'refused';

export interface DeclarationOpEnfant {
  id: string;
  opId: string;
  enfantsActuels: string[];
  enfantsCibles: string[];
  status: DeclarationOpEnfantStatus;
  source: DeclarationOpEnfantSource;
  declaredById: string | null;
  declaredAt: string;
  processedById: string | null;
  processedAt: string | null;
  expediteur: string | null;
  commentaire: string | null;
  fichierNom: string | null;
}

export interface ImportHorsPlateformeResponse {
  declaration: DeclarationOpEnfant;
  controle: ControleFichier;
}

export interface ImportHorsPlateformePayload {
  opId: string;
  expediteur: string;
  commentaire: string;
  file: File;
}

/**
 * File de vérification CSM (IS-2016) : le périmètre déclaré est déjà appliqué,
 * le CSM le contrôle après coup et marque la demande « vérifiée ».
 */
export const DECLARATION_OP_ENFANT_VERIFICATION_STATUS = {
  A_VERIFIER: 'a_verifier',
  VERIFIE: 'verifie',
} as const;

export type DeclarationOpEnfantVerificationStatus = ObjectValues<
  typeof DECLARATION_OP_ENFANT_VERIFICATION_STATUS
>;

export const DECLARATION_OP_ENFANT_VERIFICATION_STATUS_LABELS: Record<
  DeclarationOpEnfantVerificationStatus,
  string
> = {
  a_verifier: 'À vérifier',
  verifie: 'Vérifié',
};

export const DECLARATION_OP_ENFANT_SOURCE_LABELS: Record<
  DeclarationOpEnfantSource,
  string
> = {
  banatic: 'Liste Banatic confirmée',
  import_utilisateur: 'Import membre',
  import_ipper_hors_plateforme: 'Import IPPER hors plateforme',
};

export type OrderDirection = 'asc' | 'desc';
export const DEFAULT_ORDER_DIRECTION: OrderDirection = 'desc';

export interface VerificationStatutOption {
  value: DeclarationOpEnfantVerificationStatus;
  label: string;
  badgeColor: string;
  iconName: 'hourglass' | 'checkmark';
}

export const VERIFICATION_STATUT_OPTIONS: VerificationStatutOption[] = [
  {
    value: DECLARATION_OP_ENFANT_VERIFICATION_STATUS.A_VERIFIER,
    label: DECLARATION_OP_ENFANT_VERIFICATION_STATUS_LABELS.a_verifier,
    badgeColor: 'var(--signal-warning-75)',
    iconName: 'hourglass',
  },
  {
    value: DECLARATION_OP_ENFANT_VERIFICATION_STATUS.VERIFIE,
    label: DECLARATION_OP_ENFANT_VERIFICATION_STATUS_LABELS.verifie,
    badgeColor: 'var(--signal-success-alpha-20)',
    iconName: 'checkmark',
  },
];

export const VERIFIER_ERROR_LABEL = 'Le marquage « vérifié » a échoué.';
export const NO_VERIFY_PERMISSION_MESSAGE =
  "Vous n'avez pas les droits pour vérifier une demande.";

export interface VerificationPerimetre {
  id: string;
  opId: string;
  opNom: string | null;
  source: DeclarationOpEnfantSource;
  declaredById: string | null;
  declaredByEmail: string | null;
  declaredByPrenom: string | null;
  declaredByNom: string | null;
  declaredAt: string;
  nbEnfants: number;
  verificationStatus: DeclarationOpEnfantVerificationStatus;
  verifiedById: string | null;
  verifiedByEmail: string | null;
  verifiedAt: string | null;
}

export interface VerificationPerimetreEnfant {
  siren: string;
  /** Null quand le SIREN n'est plus référencé. */
  nom: string | null;
}

export interface VerificationPerimetreDetail extends VerificationPerimetre {
  /** Périmètre confirmé (après la déclaration). */
  enfants: VerificationPerimetreEnfant[];
  /** Périmètre de référence remplacé (avant la déclaration). */
  enfantsActuels: VerificationPerimetreEnfant[];
  /** Renseignés uniquement pour la source `import_ipper_hors_plateforme`. */
  expediteur: string | null;
  commentaire: string | null;
  fichierNom: string | null;
}

export interface VerificationPerimetreCounts {
  aVerifier: number;
  verifie: number;
}

export const EMPTY_VERIFICATION_COUNTS: VerificationPerimetreCounts = {
  aVerifier: 0,
  verifie: 0,
};

export interface VerificationsPerimetreResponse {
  items: VerificationPerimetre[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  /** Compteurs sur toute la file, indépendants du filtre. */
  counts: VerificationPerimetreCounts;
}

export const VERIFICATIONS_PAGE_SIZE = 10;

export interface VerificationsPerimetreListParams {
  verificationStatus: DeclarationOpEnfantVerificationStatus | null;
  orderDirection: OrderDirection;
  page: number;
  pageSize: number;
}
