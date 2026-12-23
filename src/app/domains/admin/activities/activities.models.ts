import { SiteHistoryActivity } from '@domains/sites/site-history.models';
import {
  isSiteHistoryConsentementEntityType,
  normalizeSiteHistoryDescription,
} from '@domains/sites/site-history-field-labels';
import { AuditCommonFilters } from '../admin.models';

export type AuditActivity = SiteHistoryActivity;

export type ActivityAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'STATUS_CHANGE'
  | 'LINK'
  | 'UNLINK';

export interface ActivitiesListParams extends AuditCommonFilters {
  action?: string;
  entity_type?: string;
  entity_id?: string;
  opId?: string;
}

export interface ActionConfig {
  borderColor: string;
  label: string;
  badgeColor: 'success' | 'info' | 'error' | 'warning';
}

export const ACTION_CONFIGS: Record<ActivityAction, ActionConfig> = {
  CREATE: {
    borderColor: '#2e7d32',
    label: 'Création',
    badgeColor: 'success',
  },
  UPDATE: {
    borderColor: '#1976d2',
    label: 'Modification',
    badgeColor: 'info',
  },
  DELETE: {
    borderColor: '#c62828',
    label: 'Suppression',
    badgeColor: 'error',
  },
  STATUS_CHANGE: {
    borderColor: '#ef6c00',
    label: 'Changement de statut',
    badgeColor: 'warning',
  },
  LINK: {
    borderColor: '#2e7d32',
    label: 'Rattachement',
    badgeColor: 'success',
  },
  UNLINK: {
    borderColor: '#c62828',
    label: 'Détachement',
    badgeColor: 'error',
  },
};

export const DEFAULT_ACTION_CONFIG: ActionConfig = {
  borderColor: '#757575',
  label: 'Activité',
  badgeColor: 'info',
};

// Le back n'émet que CREATE (octroi) et UPDATE (révocation) pour un consentement.
export const CONSENTEMENT_ACTION_CONFIGS: Record<string, ActionConfig> = {
  CREATE: {
    borderColor: 'var(--signal-success-40)',
    label: 'Consentement accordé',
    badgeColor: 'success',
  },
  UPDATE: {
    borderColor: 'var(--signal-error-40)',
    label: 'Consentement révoqué',
    badgeColor: 'error',
  },
};

export function resolveActivityActionConfig(activity: AuditActivity): ActionConfig {
  if (isSiteHistoryConsentementEntityType(activity.entityType)) {
    return CONSENTEMENT_ACTION_CONFIGS[activity.action] ?? DEFAULT_ACTION_CONFIG;
  }

  return ACTION_CONFIGS[activity.action as ActivityAction] ?? DEFAULT_ACTION_CONFIG;
}

const ENTITY_TYPE_LABELS: Record<string, string> = {
  consentement_collecte: 'ID du consentement',
};

export function getActivityEntityTypeLabel(entityType: string): string {
  return (
    ENTITY_TYPE_LABELS[normalizeSiteHistoryDescription(entityType)] ??
    entityType.toUpperCase()
  );
}
