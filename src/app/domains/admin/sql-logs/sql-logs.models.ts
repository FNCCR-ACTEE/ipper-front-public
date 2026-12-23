import { AuditCommonFilters } from '../admin.models';

export type SqlOperation = 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'OTHER';

export interface SqlLog {
  id: string;
  requestId: string | null;
  userId: string | null;
  userName?: string | null;
  operation: SqlOperation;
  tableName: string | null;
  statement: string;
  parameters: Record<string, unknown> | null;
  rowsAffected: number | null;
  durationMs: number;
  connectionInfo: string | null;
  createdAt: string;
}

// Query params stay snake_case: the back declares them as plain Query() without camelCase alias.
export interface SqlLogsListParams extends AuditCommonFilters {
  request_id?: string;
  operation?: string;
  table_name?: string;
  min_duration_ms?: number;
}

export interface SqlOperationConfig {
  color: string;
  borderColor: string;
  label: string;
  badgeColor: 'success' | 'info' | 'warning' | 'error';
}

export const SQL_OPERATION_CONFIGS: Record<SqlOperation, SqlOperationConfig> = {
  SELECT: {
    color: '#e3f2fd',
    borderColor: '#1976d2',
    label: 'SELECT',
    badgeColor: 'info',
  },
  INSERT: {
    color: '#e8f5e9',
    borderColor: '#2e7d32',
    label: 'INSERT',
    badgeColor: 'success',
  },
  UPDATE: {
    color: '#fff3e0',
    borderColor: '#ef6c00',
    label: 'UPDATE',
    badgeColor: 'warning',
  },
  DELETE: {
    color: '#ffebee',
    borderColor: '#c62828',
    label: 'DELETE',
    badgeColor: 'error',
  },
  OTHER: {
    color: '#f3e5f5',
    borderColor: '#7b1fa2',
    label: 'OTHER',
    badgeColor: 'info',
  },
};
