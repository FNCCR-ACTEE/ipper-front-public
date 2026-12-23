export const DEMANDE_CREATION_OP_STATUT = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REFUSED: 'refused',
} as const;

export type DemandeCreationOpStatut =
  (typeof DEMANDE_CREATION_OP_STATUT)[keyof typeof DEMANDE_CREATION_OP_STATUT];

/**
 * Demande de création d'un organisme public.
 * Les champs de traitement sont renseignés par l'API.
 */
export interface DemandeCreationOp {
  id: string;
  siren: string;
  nom: string;
  source: string;
  status: DemandeCreationOpStatut;
  requestedById: string;
  requestedByEmail: string;
  requestedByPrenom: string;
  requestedByNom: string;
  requestedAt: string;
  processedById: string | null;
  processedByEmail: string | null;
  processedAt: string | null;
  refusalReason: string | null;
  createdOpId: string | null;
}

export interface DemandesCreationOpCounts {
  pending: number;
  accepted: number;
  refused: number;
}

export const emptyDemandesCreationOpCounts: DemandesCreationOpCounts = {
  pending: 0,
  accepted: 0,
  refused: 0,
};

export interface DemandesCreationOpResponse {
  items: DemandeCreationOp[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: DemandesCreationOpCounts;
}

export interface DemandeCreationOpState {
  siren: string;
  nom: string;
  state: DemandeCreationOpStatut;
  requestedAt: string;
  requestedByMe: boolean;
}

/** Champs connus du demandeur. L'API attribue l'identifiant, le statut et les dates. */
export interface CreateDemandeCreationOpPayload {
  siren: string;
  nom: string;
  source: string;
  requestedById: string;
  requestedByEmail: string;
  requestedByPrenom: string;
  requestedByNom: string;
}
