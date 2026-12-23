export const DEMANDE_ACCES_STATUT = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REFUSED: 'refused',
} as const;

export type DemandeAccesStatut =
  (typeof DEMANDE_ACCES_STATUT)[keyof typeof DEMANDE_ACCES_STATUT];

export type DemandeAccesTypeOrganisation = 'private' | 'public';

export type DemandeAccesOrderBy =
  | 'dateDemande'
  | 'nom'
  | 'prenom'
  | 'statut'
  | 'roles'
  | 'collectivite'
  | 'siren'
  | 'email';

export interface DemandeAcces {
  id: string;
  userId: string;
  dateDemande: string;
  nom: string;
  prenom: string;
  statut: DemandeAccesStatut;
  role: string | null;
  collectivite: string;
  siren: string;
  email: string;
  responsablePrenom: string | null;
  responsableNom: string | null;
  responsableEmail: string | null;
  contexteMission: string | null;
  motifRefus: string | null;
  dateTraitement: string | null;
}

export interface DemandesAccesCounts {
  pending: number;
  accepted: number;
  refused: number;
}

export const emptyDemandesAccesCounts: DemandesAccesCounts = {
  pending: 0,
  accepted: 0,
  refused: 0,
};

export type DemandesAccesPendingCounts = Record<
  DemandeAccesTypeOrganisation,
  number | null
>;

export const UNKNOWN_PENDING_COUNTS: DemandesAccesPendingCounts = {
  public: null,
  private: null,
};

export interface DemandesAccesResponse {
  items: DemandeAcces[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: DemandesAccesCounts;
}

export interface DemandesAccesListParams {
  status?: DemandeAccesStatut;
  search?: string;
  typeOrganisation?: DemandeAccesTypeOrganisation;
  opId?: string;
  userId?: string;
  orderBy?: DemandeAccesOrderBy;
  page?: number;
  pageSize?: number;
}
