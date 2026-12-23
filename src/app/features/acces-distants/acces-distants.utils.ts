import {
  API_KEY_SCOPE,
  API_KEY_SCOPE_LABEL,
  API_KEY_STATUS,
  ApiKey,
  ApiKeyScope,
  ApiKeyStatus,
  CreatedApiKey,
} from '@domains/admin/cles-api/cles-api.models';
import { applySorts } from '@shared/tools/filter-sort.utils';
import { formatShortDate } from '@shared/tools/tools';
import { SortCondition } from '@shared/types/filter-sort.types';
import { ACCES_DISTANTS_FILTER_SORT_CONFIG, OpApiKeyRow } from './acces-distants.model';

const NEVER_USED_LABEL = 'Jamais';
const NEW_KEY_WINDOW_MS = 24 * 60 * 60 * 1000;

export const MAX_ACTIVE_OP_API_KEYS = 10;

export const ACTIVE_KEY_LIMIT_MESSAGE =
  'Votre collectivité a atteint 10 clés actives, le maximum autorisé. Révoquez une clé dont vous n’avez plus besoin pour en créer une nouvelle.';

export function activeKeyRenewNotice(prefix: string, expiresAtLabel: string): string {
  return `Une nouvelle clé sera créée avec ces réglages, que vous pouvez modifier. L’ancienne clé (${prefix}) reste active jusqu’au ${expiresAtLabel} pour éviter une coupure : révoquez-la une fois votre outil mis à jour.`;
}

export function isNewApiKey(createdAt: string, now = Date.now()): boolean {
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) {
    return false;
  }
  const age = now - created;
  return age >= 0 && age < NEW_KEY_WINDOW_MS;
}

const STATUS_LABEL: Record<ApiKeyStatus, string> = {
  [API_KEY_STATUS.ACTIVE]: 'Active',
  [API_KEY_STATUS.EXPIRED]: 'Expirée',
  [API_KEY_STATUS.REVOKED]: 'Révoquée',
};

/** Libellés d'étiquette de l'onglet collectivité (plus courts que ceux de l'admin). */
const SCOPE_BADGE_LABEL: Partial<Record<ApiKeyScope, string>> = {
  [API_KEY_SCOPE.SITES_BATIMENTS_READ]: 'Sites et bâtiments',
  [API_KEY_SCOPE.ENERGIES_PDL_READ]: 'PDL et consommations',
  [API_KEY_SCOPE.FLOTTE_VEHICULES_READ]: 'Véhicules',
  [API_KEY_SCOPE.ECLAIRAGE_PUBLIC_READ]: 'Éclairage public',
};

export function scopeBadgeLabel(scope: string): string {
  const known = SCOPE_BADGE_LABEL[scope as ApiKeyScope];
  if (known) {
    return known;
  }
  return API_KEY_SCOPE_LABEL[scope as ApiKeyScope] ?? scope;
}

export function scopeSummaryLabels(scopes: readonly string[]): string[] {
  return scopes
    .map((scope) => scope.trim())
    .filter((scope) => scope.length > 0)
    .map((scope) => API_KEY_SCOPE_LABEL[scope as ApiKeyScope] ?? scope);
}

export interface CreatedOpApiKeyRecap {
  name: string;
  secret: string;
  keyPrefix: string | null;
  commentaire: string | null;
  scopeSummary: string;
  accessibleData: string;
  createdAtLabel: string;
  createdByName: string | null;
  expiresAtLabel: string;
  lastUsedLabel: string;
}

export function createdOpApiKeyRecap(input: {
  created: CreatedApiKey;
  fallbackScopes: readonly string[];
  fallbackComment: string | null;
  fallbackExpiresAt: string | null;
  fallbackAuthor: string | null;
  createdAt?: string;
}): CreatedOpApiKeyRecap {
  const scopes =
    input.created.scopes.length > 0 ? input.created.scopes : input.fallbackScopes;
  const labels = scopeSummaryLabels(scopes);
  const author = input.created.createdByName ?? input.fallbackAuthor;
  return {
    name: input.created.name,
    secret: input.created.secret,
    keyPrefix: input.created.keyPrefix,
    commentaire: input.created.commentaire ?? input.fallbackComment,
    scopeSummary: labels.join(' · '),
    accessibleData: labels.join(', '),
    createdAtLabel: formatShortDate(input.created.createdAt ?? input.createdAt) ?? '—',
    createdByName: author && author.length > 0 ? author : null,
    expiresAtLabel:
      formatShortDate(input.created.expiresAt ?? input.fallbackExpiresAt) ?? '—',
    lastUsedLabel: NEVER_USED_LABEL,
  };
}

export function toOpApiKeyRow(key: ApiKey, now = Date.now()): OpApiKeyRow {
  const scopeLabels = key.scopes
    .map((scope) => scope.trim())
    .filter((scope) => scope.length > 0)
    .map((scope) => scopeBadgeLabel(scope));
  return {
    id: key.id,
    name: key.name,
    commentaire: key.commentaire,
    keyPrefix: key.keyPrefix,
    scopeLabels,
    scopeSummary: scopeSummaryLabels(key.scopes).join(' · '),
    donneesAccessibles: scopeLabels.join(', '),
    createdAt: key.createdAt,
    createdAtLabel: formatShortDate(key.createdAt) ?? '—',
    createdByName: key.createdByName,
    expiresAt: key.expiresAt,
    expiresAtLabel: formatShortDate(key.expiresAt) ?? '—',
    lastUsedAt: key.lastUsedAt,
    lastUsedLabel: formatShortDate(key.lastUsedAt) ?? NEVER_USED_LABEL,
    status: key.status,
    statusLabel: STATUS_LABEL[key.status],
    canRevoke: key.status === API_KEY_STATUS.ACTIVE,
    canRenew: key.status !== API_KEY_STATUS.REVOKED,
    isNew: isNewApiKey(key.createdAt, now),
  };
}

export function sortOpApiKeys(
  keys: readonly ApiKey[],
  sorts: SortCondition[],
): OpApiKeyRow[] {
  return applySorts(
    keys.map((key) => toOpApiKeyRow(key)),
    sorts,
    ACCES_DISTANTS_FILTER_SORT_CONFIG,
  );
}
