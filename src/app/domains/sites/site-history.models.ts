import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';

export interface SiteHistoryActivity {
  id: string;
  userId: string;
  userName?: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  reason?: string;
  requestId?: string;
  opId?: string;
  opName?: string;
  entityName?: string;
  parentEntityType?: string;
  parentEntityId?: string;
  parentEntityName?: string;
  createdAt: string;
}

export interface SiteHistoryDayGroup {
  dateKey: string;
  count: number;
  activities: SiteHistoryActivity[];
}

export type SiteHistoryValueType = 'removed' | 'added';

export interface SiteHistoryValueChanges {
  removed: string | null;
  added: string | null;
}

export interface SiteHistoryFieldChange {
  key: string;
  label: string;
  removed: string | null;
  added: string | null;
}

export interface SiteHistoryPdlContext {
  pdlsById: Record<string, PointDeLivraison>;
  typeEnergies: TypeEnergie[];
}
