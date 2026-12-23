import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { Tools } from '@shared/tools/tools';
import { firstValueFrom, map } from 'rxjs';
import { AuditListResponse } from '../admin.models';
import { ActivitiesListParams, AuditActivity } from './activities.models';

function readString(
  raw: Record<string, unknown>,
  camelKey: string,
  snakeKey: string,
): string | undefined {
  const value = raw[camelKey] ?? raw[snakeKey];
  return typeof value === 'string' ? value : undefined;
}

function readNullableRecord(
  raw: Record<string, unknown>,
  camelKey: string,
  snakeKey: string,
): Record<string, unknown> | null | undefined {
  const value = raw[camelKey] ?? raw[snakeKey];

  if (value === null) {
    return null;
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}

export function mapAuditActivityFromApi(raw: Record<string, unknown>): AuditActivity {
  return {
    id: String(raw['id'] ?? ''),
    userId: String(raw['userId'] ?? raw['user_id'] ?? ''),
    userName: readString(raw, 'userName', 'user_name'),
    action: String(raw['action'] ?? ''),
    entityType: String(raw['entityType'] ?? raw['entity_type'] ?? ''),
    entityId: String(raw['entityId'] ?? raw['entity_id'] ?? ''),
    description: String(raw['description'] ?? ''),
    oldValues: readNullableRecord(raw, 'oldValues', 'old_values') ?? undefined,
    newValues: readNullableRecord(raw, 'newValues', 'new_values') ?? undefined,
    reason: readString(raw, 'reason', 'reason'),
    requestId: readString(raw, 'requestId', 'request_id'),
    opId: readString(raw, 'opId', 'op_id'),
    opName: readString(raw, 'opName', 'op_name'),
    entityName: readString(raw, 'entityName', 'entity_name'),
    parentEntityType: readString(raw, 'parentEntityType', 'parent_entity_type'),
    parentEntityId: readString(raw, 'parentEntityId', 'parent_entity_id'),
    parentEntityName: readString(raw, 'parentEntityName', 'parent_entity_name'),
    createdAt: String(raw['createdAt'] ?? raw['created_at'] ?? ''),
  };
}

@Injectable({ providedIn: 'root' })
export class ActivitiesApiService {
  private _httpClient = inject(HttpClient);
  private _getApiUrl = ApiBaseService.buildApiUrl;

  public async getActivities(filters: ActivitiesListParams): Promise<AuditActivity[]> {
    return firstValueFrom(
      this._httpClient
        .get<AuditListResponse<Record<string, unknown>>>(
          this._getApiUrl('audits/activities'),
          {
            params: Tools.buildHttpParams(filters),
          },
        )
        .pipe(map((response) => response.items.map(mapAuditActivityFromApi))),
    );
  }
}
