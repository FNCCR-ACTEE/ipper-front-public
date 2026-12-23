export type AuditType = 'activities' | 'http-logs' | 'sql-logs';

export interface LogTypeOption {
  value: AuditType;
  label: string;
  description: string;
}

export interface AuditListResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AuditCommonFilters {
  user_id?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}
