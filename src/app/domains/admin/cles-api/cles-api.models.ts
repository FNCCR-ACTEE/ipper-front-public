export const API_KEY_USAGE = {
  INTERNE: 'interne',
  COLLECTIVITE: 'collectivite',
} as const;

export function isCollectiviteApiKey(key: { usage: string }): boolean {
  const usage = key.usage.trim().toLowerCase();
  return usage === API_KEY_USAGE.COLLECTIVITE || usage === 'collectivité';
}

export const API_KEY_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  REVOKED: 'revoked',
} as const;

export type ApiKeyStatus = (typeof API_KEY_STATUS)[keyof typeof API_KEY_STATUS];

/** Valeurs de `portee` pour une clé interne. `tous_les_op` n'a pas d'`opIds`. */
export const API_KEY_LIST_PORTEE = {
  TOUS_LES_OP: 'tous_les_op',
  OP_CHOISIS: 'op_choisis',
} as const;

export type ApiKeyListPortee =
  (typeof API_KEY_LIST_PORTEE)[keyof typeof API_KEY_LIST_PORTEE];

export interface ApiKeyOp {
  siren: string;
  nom: string;
}

export const API_KEY_SCOPE = {
  SITES_BATIMENTS_READ: 'sites_batiments:read',
  ENERGIES_PDL_READ: 'energies_pdl:read',
  FLOTTE_VEHICULES_READ: 'flotte_vehicules:read',
  ECLAIRAGE_PUBLIC_READ: 'eclairage_public:read',
  STATISTIQUES_READ: 'stats:read',
  SITES_IMPORT_WRITE: 'administration:write',
} as const;

export type ApiKeyScope = (typeof API_KEY_SCOPE)[keyof typeof API_KEY_SCOPE];

export const API_KEY_SCOPE_LABEL: Record<ApiKeyScope, string> = {
  [API_KEY_SCOPE.SITES_BATIMENTS_READ]: 'Sites et bâtiments',
  [API_KEY_SCOPE.ENERGIES_PDL_READ]: 'Points de livraison et consommations',
  [API_KEY_SCOPE.FLOTTE_VEHICULES_READ]: 'Véhicules',
  [API_KEY_SCOPE.ECLAIRAGE_PUBLIC_READ]: 'Éclairage public',
  [API_KEY_SCOPE.STATISTIQUES_READ]: 'Statistiques',
  [API_KEY_SCOPE.SITES_IMPORT_WRITE]: 'Import de sites',
};

export const GLOBAL_ONLY_SCOPES: readonly ApiKeyScope[] = [
  API_KEY_SCOPE.STATISTIQUES_READ,
  API_KEY_SCOPE.SITES_IMPORT_WRITE,
];

export const DEFAULT_RATE_LIMIT_PER_MIN = 60;

export interface CreateApiKeyPayload {
  name: string;
  commentaire?: string;
  portee: ApiKeyListPortee;
  opIds: string[];
  scopes: ApiKeyScope[];
  expiresAt: string | null;
  rateLimitPerMin: number;
}

/** Création depuis Accès distants : nom, organisme propriétaire, scopes et échéance. */
export interface CreateOpApiKeyPayload {
  name: string;
  commentaire?: string;
  ownerOpId: string;
  scopes: ApiKeyScope[];
  expiresAt: string;
}

export interface CreatedApiKey {
  id: string;
  name: string;
  secret: string;
  keyPrefix: string | null;
  commentaire: string | null;
  createdAt: string | null;
  createdByName: string | null;
  expiresAt: string | null;
  scopes: string[];
}

export interface UpdateApiKeyPayload {
  name: string;
  commentaire?: string;
  portee: ApiKeyListPortee;
  opIds: string[];
  scopes: ApiKeyScope[];
}

export interface ApiKey {
  id: string;
  name: string;
  commentaire: string | null;
  keyPrefix: string;
  usage: string;
  portee: ApiKeyListPortee;
  scopes: string[];
  ops: ApiKeyOp[];
  status: ApiKeyStatus;
  createdByUserId: string | null;
  createdByName: string | null;
  expiresAt: string | null;
  revokedByUserId: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeyList {
  items: ApiKey[];
  total: number;
  nombreActives: number;
}
