import { ObjectValues } from '@shared/tools/tools';

export const DISTRIBUTOR = {
  ENEDIS: 'enedis',
  GRDF: 'grdf',
} as const;
export type Distributor = ObjectValues<typeof DISTRIBUTOR>;

export const CONSENTEMENT_COLLECTE_STATUS = {
  ACTIVE: 'active',
  REVOKED: 'revoked',
} as const;
export type ConsentementCollecteStatus = ObjectValues<
  typeof CONSENTEMENT_COLLECTE_STATUS
>;

export interface ConsentementCollecteCreate {
  opId: string;
  dataCollectionAccepted: boolean;
  privacyNoticeAcknowledged: boolean;
}

export interface ConsentementCollecteResponse {
  id: string;
  opId: string;
  provider: Distributor;
  status: ConsentementCollecteStatus;
  grantedById: string | null;
  grantedAt: string;
  revokedAt: string | null;
  revokedById: string | null;
  revokeRequestedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Consentement {
  id: string;
  provider: Distributor;
  status: ConsentementCollecteStatus;
  opId: string;
  grantedAt: string;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
  organismePublic: {
    id: string;
    nom: string;
    typeOp: string;
  };
  grantedBy: {
    id: string;
    email: string;
  } | null;
  revokedBy: {
    id: string;
    email: string;
  } | null;
  revokeRequestedBy: {
    id: string;
    email: string;
  } | null;
}

export interface GetConsentementsResponse {
  total: number;
  items: Consentement[];
}

export const BANDEAU_CONSENTEMENT_VARIANTE = {
  AUCUN: 'aucun',
  ADMIN: 'admin',
  RELANCER_ADMIN: 'relancer_admin',
  PROPOSER_ADMIN: 'proposer_admin',
} as const;
export type BandeauConsentementVariante = ObjectValues<
  typeof BANDEAU_CONSENTEMENT_VARIANTE
>;
export type BandeauConsentementVarianteVisible = Exclude<
  BandeauConsentementVariante,
  typeof BANDEAU_CONSENTEMENT_VARIANTE.AUCUN
>;

export interface BandeauConsentement {
  adminEmails: string[];
  consentementEnedisActif: boolean;
  hasAdmin: boolean;
  isAdmin: boolean;
  variante: BandeauConsentementVariante;
}
