import { AuditCommonFilters } from '../admin.models';

export interface HttpLog {
  id: string;
  userId: string | null;
  userName: string | null;
  method: string;
  path: string;
  queryParams: string | null;
  statusCode: number;
  durationMs: number;
  ipAddress: string | null;
  userAgent: string | null;
  requestBody: Record<string, unknown> | null;
  responseBody: Record<string, unknown> | null;
  createdAt: string;
}

// Query params stay snake_case: the back declares them as plain Query() without camelCase alias.
export interface HttpLogsListParams extends AuditCommonFilters {
  method?: string;
  path?: string;
  status_code?: number;
  min_status_code?: number;
  min_duration_ms?: number;
}

export interface HttpStatusConfig {
  color: string;
  borderColor: string;
  label: string;
  badgeColor: 'success' | 'info' | 'warning' | 'error';
}

export const HTTP_STATUS_CONFIGS: Record<string, HttpStatusConfig> = {
  '2xx': {
    color: '#e8f5e9',
    borderColor: '#2e7d32',
    label: 'Succès',
    badgeColor: 'success',
  },
  '3xx': {
    color: '#e3f2fd',
    borderColor: '#1976d2',
    label: 'Redirection',
    badgeColor: 'info',
  },
  '4xx': {
    color: '#fff3e0',
    borderColor: '#ef6c00',
    label: 'Erreur client',
    badgeColor: 'warning',
  },
  '5xx': {
    color: '#ffebee',
    borderColor: '#c62828',
    label: 'Erreur serveur',
    badgeColor: 'error',
  },
};

export function getHttpStatusConfig(statusCode: number): HttpStatusConfig {
  if (statusCode >= 200 && statusCode < 300) return HTTP_STATUS_CONFIGS['2xx'];
  if (statusCode >= 300 && statusCode < 400) return HTTP_STATUS_CONFIGS['3xx'];
  if (statusCode >= 400 && statusCode < 500) return HTTP_STATUS_CONFIGS['4xx'];
  if (statusCode >= 500) return HTTP_STATUS_CONFIGS['5xx'];

  return HTTP_STATUS_CONFIGS['4xx'];
}
