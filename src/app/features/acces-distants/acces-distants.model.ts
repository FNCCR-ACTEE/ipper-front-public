import { ApiKeyStatus } from '@domains/admin/cles-api/cles-api.models';
import { FilterCategoryType, FilterSortConfig } from '@shared/types/filter-sort.types';

export const ACCES_DISTANTS_COLUMNS = {
  key: 'Clé',
  data: 'Données accessibles',
  createdAt: 'Créée le',
  expiresAt: 'Expire le',
  lastUsed: 'Dernière utilisation',
  status: 'Statut',
  actions: 'Actions',
} as const;

export interface CreatedKeyNotice {
  name: string;
  renewedFrom: { prefix: string; expiresAtLabel: string } | null;
}

export const ACCES_DISTANTS_SORTABLE_COLUMNS = [
  ACCES_DISTANTS_COLUMNS.key,
  ACCES_DISTANTS_COLUMNS.data,
  ACCES_DISTANTS_COLUMNS.createdAt,
  ACCES_DISTANTS_COLUMNS.expiresAt,
  ACCES_DISTANTS_COLUMNS.lastUsed,
  ACCES_DISTANTS_COLUMNS.status,
] as const;

export const ACCES_DISTANTS_FILTER_SORT_CONFIG: FilterSortConfig = {
  columns: [
    {
      label: ACCES_DISTANTS_COLUMNS.key,
      fieldKey: 'name',
      type: FilterCategoryType.TEXT,
    },
    {
      label: ACCES_DISTANTS_COLUMNS.data,
      fieldKey: 'donneesAccessibles',
      type: FilterCategoryType.TEXT,
    },
    {
      label: ACCES_DISTANTS_COLUMNS.createdAt,
      fieldKey: 'createdAt',
      type: FilterCategoryType.DATE,
    },
    {
      label: ACCES_DISTANTS_COLUMNS.expiresAt,
      fieldKey: 'expiresAt',
      type: FilterCategoryType.DATE,
    },
    {
      label: ACCES_DISTANTS_COLUMNS.lastUsed,
      fieldKey: 'lastUsedAt',
      type: FilterCategoryType.DATE,
    },
    {
      label: ACCES_DISTANTS_COLUMNS.status,
      fieldKey: 'statusLabel',
      type: FilterCategoryType.TEXT,
    },
  ],
};

export interface OpApiKeyRow extends Record<string, unknown> {
  id: string;
  name: string;
  commentaire: string | null;
  keyPrefix: string;
  scopeLabels: string[];
  scopeSummary: string;
  donneesAccessibles: string;
  createdAt: string;
  createdAtLabel: string;
  createdByName: string | null;
  expiresAt: string | null;
  expiresAtLabel: string;
  lastUsedAt: string | null;
  lastUsedLabel: string;
  status: ApiKeyStatus;
  statusLabel: string;
  canRevoke: boolean;
  canRenew: boolean;
  isNew: boolean;
}
