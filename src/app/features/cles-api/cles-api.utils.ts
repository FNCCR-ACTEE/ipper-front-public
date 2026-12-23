import {
  API_KEY_LIST_PORTEE,
  API_KEY_SCOPE_LABEL,
  API_KEY_STATUS,
  ApiKey,
  ApiKeyOp,
  ApiKeyScope,
  ApiKeyStatus,
} from '@domains/admin/cles-api/cles-api.models';
import { formatShortDate, ONE_DAY_IN_MS, Tools } from '@shared/tools/tools';
import { applySorts } from '@shared/tools/filter-sort.utils';
import { SortCondition } from '@shared/types/filter-sort.types';
import { ApiKeyExpiry, ApiKeyRow, CLES_API_FILTER_SORT_CONFIG } from './cles-api.model';

export const ALL_ORGANISATIONS_LABEL = 'Tous les OP';
export const EXPIRY_WARNING_MAX_DAYS = 30;
const NEVER_USED_LABEL = 'Jamais';

const STATUS_LABEL: Record<ApiKeyStatus, string> = {
  [API_KEY_STATUS.ACTIVE]: 'Active',
  [API_KEY_STATUS.EXPIRED]: 'Expirée',
  [API_KEY_STATUS.REVOKED]: 'Révoquée',
};

export function ownerLabel(ops: readonly ApiKeyOp[]): string {
  const owner = ops.find((op) => op.nom.trim().length > 0 || op.siren.trim().length > 0);
  if (!owner) {
    return '—';
  }
  return owner.nom.trim() || owner.siren.trim();
}

export function porteeLabel(portee: string, ops: readonly ApiKeyOp[]): string {
  if (portee === API_KEY_LIST_PORTEE.TOUS_LES_OP) {
    return ALL_ORGANISATIONS_LABEL;
  }

  const organisations = ops
    .map((op) => op.nom.trim() || op.siren.trim())
    .filter((label) => label.length > 0);
  if (organisations.length === 0) {
    return '—';
  }
  if (organisations.length === 1) {
    return organisations[0];
  }
  return `${organisations[0]} +${organisations.length - 1}`;
}

export function scopeLabel(scope: string): string {
  return API_KEY_SCOPE_LABEL[scope as ApiKeyScope] ?? scope;
}

export function accessibleDataLabel(scopes: readonly string[]): string {
  const labels = new Set<string>();
  for (const value of scopes) {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      labels.add(scopeLabel(trimmed));
    }
  }
  return labels.size > 0 ? [...labels].join(', ') : '—';
}

export function calendarDaysUntil(iso: string, now: Date): number | null {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) {
    return null;
  }
  const diff = startOfLocalDay(target) - startOfLocalDay(now);
  return Math.round(diff / ONE_DAY_IN_MS);
}

export function formatExpiry(expiresAt: string | null, now = new Date()): ApiKeyExpiry {
  if (!expiresAt) {
    return { label: 'Sans expiration', warning: true };
  }

  const dateLabel = formatShortDate(expiresAt);
  if (!dateLabel) {
    return { label: '—', warning: false };
  }

  const days = calendarDaysUntil(expiresAt, now);
  if (days !== null && days >= 0 && days <= EXPIRY_WARNING_MAX_DAYS) {
    return { label: `${dateLabel} (${days} j)`, warning: true };
  }

  return { label: dateLabel, warning: false };
}

export interface ApiKeyRowsOptions {
  matchOrganisme?: boolean;
  editable?: boolean;
}

export function toApiKeyRow(
  key: ApiKey,
  now = new Date(),
  options: ApiKeyRowsOptions = {},
): ApiKeyRow {
  const actions = apiKeyActions(key.status, options.editable !== false);
  return {
    id: key.id,
    name: key.name,
    commentaire: key.commentaire,
    keyPrefix: key.keyPrefix,
    portee: porteeLabel(key.portee, key.ops),
    organisme: ownerLabel(key.ops),
    donneesAccessibles: accessibleDataLabel(key.scopes),
    createdAt: key.createdAt,
    createdAtLabel: formatShortDate(key.createdAt) ?? '—',
    expiresAt: key.expiresAt,
    expiry: formatExpiry(key.expiresAt, now),
    lastCallLabel: formatShortDate(key.lastUsedAt) ?? NEVER_USED_LABEL,
    status: key.status,
    statusLabel: STATUS_LABEL[key.status],
    ...actions,
  };
}

export function matchesApiKeyQuery(
  key: ApiKey,
  query: string,
  matchOrganisme = false,
): boolean {
  const term = query.trim();
  if (term.length === 0) {
    return true;
  }
  if (
    Tools.valueIncludesTerm(key.name, term) ||
    Tools.valueIncludesTerm(key.keyPrefix, term)
  ) {
    return true;
  }
  if (!matchOrganisme) {
    return false;
  }
  return key.ops.some(
    (op) =>
      Tools.valueIncludesTerm(op.nom, term) || Tools.valueIncludesTerm(op.siren, term),
  );
}

export function selectApiKeyRows(
  keys: ApiKey[],
  query: string,
  activeOnly: boolean,
  sorts: SortCondition[],
  now = new Date(),
  options: ApiKeyRowsOptions = {},
): ApiKeyRow[] {
  const matching = keys.filter((key) => {
    if (activeOnly && key.status !== API_KEY_STATUS.ACTIVE) {
      return false;
    }
    return matchesApiKeyQuery(key, query, options.matchOrganisme === true);
  });
  const rows = matching.map((key) => toApiKeyRow(key, now, options));
  return applySorts(rows, sorts, CLES_API_FILTER_SORT_CONFIG);
}

function apiKeyActions(
  status: ApiKeyStatus,
  editable: boolean,
): Pick<ApiKeyRow, 'canEdit' | 'canRenew' | 'canRevoke'> {
  return {
    canEdit: editable && status === API_KEY_STATUS.ACTIVE,
    canRenew:
      editable && (status === API_KEY_STATUS.ACTIVE || status === API_KEY_STATUS.EXPIRED),
    canRevoke: status === API_KEY_STATUS.ACTIVE,
  };
}

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}
