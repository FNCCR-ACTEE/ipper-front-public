import { DemandeAccesStatut } from '@domains/admin/demandes-acces/demandes-acces.models';

export enum TypeOP {
  COMMUNE = 'commune',
  CC = 'cc',
  CU = 'cu',
  CA = 'ca',
  METRO = 'metro',
  EPCI_SFP = 'epci_sfp',
  DEPARTEMENT = 'departement',
  REGION = 'region',
  ETAT = 'etat',
  AGENCE_ETAT = 'agence_etat',
  EPT = 'ept',
  SMF = 'smf',
  AUTRE = 'autre',
  SYNDICAT_INTERCOMMUNAL_AUTRE = 'syndicat_intercommunal_autre',
  SYNDICAT_INTERCOMMUNAL_A_VOCATION = 'syndicat_intercommunal_a_vocation',
  SYNDICAT_INTERCOMMUNAL_A_VOCATION_MULTIPLE = 'syndicat_intercommunal_a_vocation_multiple',
  COLLECTIVITE_TERRITORIALE_SPECIFIQUE = 'collectivite_territoriale_specifique',
  SYNDICAT_MIXTE = 'syndicat_mixte',
  INTERCOMMUNALITE = 'intercommunalite',
  SMO = 'smo',
  COLLECTIVITE_DE_PARIS = 'collectivite_de_paris',
  SIVU = 'sivu',
  MET69 = 'met69',
  SIVOM = 'sivom',
  PETR = 'petr',
}

export const TYPE_OP_LABELS: Record<TypeOP, string> = {
  [TypeOP.COMMUNE]: 'Commune',
  [TypeOP.CC]: 'Communauté de communes',
  [TypeOP.CU]: 'Communauté urbaine',
  [TypeOP.CA]: 'Communauté d’agglomération',
  [TypeOP.METRO]: 'Métropole',
  [TypeOP.EPCI_SFP]: 'EPCI sans fiscalité propre',
  [TypeOP.DEPARTEMENT]: 'Département',
  [TypeOP.REGION]: 'Région',
  [TypeOP.ETAT]: 'État',
  [TypeOP.AGENCE_ETAT]: 'Agence de l’État',
  [TypeOP.EPT]: 'Établissement public territorial',
  [TypeOP.SMF]: 'Syndicat mixte fermé',
  [TypeOP.AUTRE]: 'Autre',
  [TypeOP.SYNDICAT_INTERCOMMUNAL_AUTRE]: 'Syndicat intercommunal',
  [TypeOP.SYNDICAT_INTERCOMMUNAL_A_VOCATION]: 'Syndicat intercommunal à vocation unique',
  [TypeOP.SYNDICAT_INTERCOMMUNAL_A_VOCATION_MULTIPLE]:
    'Syndicat intercommunal à vocation multiple',
  [TypeOP.COLLECTIVITE_TERRITORIALE_SPECIFIQUE]: 'Collectivité territoriale spécifique',
  [TypeOP.SYNDICAT_MIXTE]: 'Syndicat mixte',
  [TypeOP.INTERCOMMUNALITE]: 'Intercommunalité',
  [TypeOP.SMO]: 'Syndicat mixte ouvert',
  [TypeOP.COLLECTIVITE_DE_PARIS]: 'Ville de Paris',
  [TypeOP.SIVU]: 'Syndicat intercommunal à vocation unique (SIVU)',
  [TypeOP.MET69]: 'Métropole de Lyon',
  [TypeOP.SIVOM]: 'Syndicat intercommunal à vocation multiple (SIVOM)',
  [TypeOP.PETR]: 'Pôle d’équilibre territorial et rural',
};

export interface OP {
  id: string;
  typeOp: TypeOP;
  nom: string;
  children: OP[];
}

export type DeclarationEnfantStatus = 'pending' | 'accepted' | 'refused' | null;

export interface DeclarationEnfant {
  opId: string | null;
  declarationValidee: boolean | null;
  status: DeclarationEnfantStatus | null;
}

export interface DeclarationEnfantResponse {
  opId: string;
  declarationValidee: boolean;
  status: DeclarationEnfantStatus;
  declaree: boolean | null;
  isAdmin: boolean;
}

export type OPParent = Omit<OP, 'children'>;

export interface OpFavorite {
  id: string;
  nom: string;
  children: OpFavorite[];
}

export interface GetOpFavoriteListResponse {
  userId: string;
  favorites: OpFavorite[];
  total: number;
}

export interface GetOpListResponse {
  organismes: OP[];
}

export interface PatchOpFavoriteListResponse {
  success: boolean;
  addedCount: number;
  deletedCount: number;
}

export interface OpState {
  selectedOpId: string | null;
  filterOp: string;
  filterFavorite: string;
  opTree: OP | null;
  isOpTreeLoading: boolean;
}

export type JourneyType =
  'known_op' | 'public_op_external' | 'private_entity' | 'not_found';

export type VerificationSource = 'database' | 'external_api';

export interface OrganizationVerificationResponse {
  status: JourneyType;
  opName: string;
  type: 'public' | 'private' | null;
  source: VerificationSource;
  siren: string;
}

export interface DemandeAccesPayload {
  contactPrenom: string;
  contactNom: string;
  contactEmail: string;
  justification: string;
  opId: string;
  opName: string;
}

export interface OpSearchHit {
  siren: string;
  nom: string;
}

export interface MyDemandeAcces {
  id: string;
  opId: string;
  opNom: string;
  status: DemandeAccesStatut;
  createdAt: string;
  updatedAt: string;
}

export interface VerifiedOp {
  input: string;
  siren: string;
  status: 'found' | 'error';
  op: OP;
}

export interface OrganizationListVerificationResponse {
  results: VerifiedOp[];
  summary: {
    total: number;
    found: number;
    errors: number;
  };
}

/**
 * Résultat de la résolution de l'organisme d'un utilisateur à partir de son SIRET.
 * `op` est null uniquement lorsque le SIREN est introuvable (`not_found`).
 */
export interface ResolvedUserOp {
  siren: string;
  op: OP | null;
  journeyType: JourneyType;
  source: VerificationSource;
}
