import type { ObjectValues } from '@shared/tools/tools';
import { FilterCategoryType, FilterSortConfig } from '@shared/types/filter-sort.types';
import { ApiKeyStatus } from '@domains/admin/cles-api/cles-api.models';

export const CLES_API_TABS = {
  INTERNES: 'internes',
  COLLECTIVITES: 'collectivites',
} as const;

export type ClesApiTab = ObjectValues<typeof CLES_API_TABS>;

export const CLES_API_COLUMNS = {
  key: 'Clé',
  portee: 'Portée',
  owner: 'OP propriétaire',
  data: 'Données accessibles',
  createdAt: 'Créée le',
  expiresAt: 'Expire le',
  lastCall: 'Dernier appel',
  status: 'Statut',
  actions: 'Actions',
} as const;

export const CLES_API_SORTABLE_COLUMNS = [
  CLES_API_COLUMNS.key,
  CLES_API_COLUMNS.portee,
  CLES_API_COLUMNS.createdAt,
  CLES_API_COLUMNS.expiresAt,
  CLES_API_COLUMNS.status,
] as const;

export const CLES_API_COLLECTIVITES_SORTABLE_COLUMNS = [
  CLES_API_COLUMNS.key,
  CLES_API_COLUMNS.createdAt,
  CLES_API_COLUMNS.expiresAt,
  CLES_API_COLUMNS.status,
] as const;

export const CLES_API_FILTER_SORT_CONFIG: FilterSortConfig = {
  columns: [
    {
      label: CLES_API_COLUMNS.key,
      fieldKey: 'name',
      type: FilterCategoryType.TEXT,
    },
    {
      label: CLES_API_COLUMNS.portee,
      fieldKey: 'portee',
      type: FilterCategoryType.TEXT,
    },
    {
      label: CLES_API_COLUMNS.createdAt,
      fieldKey: 'createdAt',
      type: FilterCategoryType.DATE,
    },
    {
      label: CLES_API_COLUMNS.expiresAt,
      fieldKey: 'expiresAt',
      type: FilterCategoryType.DATE,
    },
    {
      label: CLES_API_COLUMNS.status,
      fieldKey: 'statusLabel',
      type: FilterCategoryType.TEXT,
    },
  ],
};

export interface ApiKeyExpiry {
  label: string;
  warning: boolean;
}

export interface ApiKeyRow extends Record<string, unknown> {
  id: string;
  name: string;
  commentaire: string | null;
  keyPrefix: string;
  portee: string;
  organisme: string;
  donneesAccessibles: string;
  createdAt: string;
  createdAtLabel: string;
  expiresAt: string | null;
  expiry: ApiKeyExpiry;
  lastCallLabel: string;
  status: ApiKeyStatus;
  statusLabel: string;
  canEdit: boolean;
  canRenew: boolean;
  canRevoke: boolean;
}
