import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource, signal } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { firstValueFrom } from 'rxjs';
import {
  isRecord,
  readNumber,
  readString,
  readStringArray,
} from '@shared/tools/record.utils';
import {
  API_KEY_LIST_PORTEE,
  API_KEY_STATUS,
  ApiKey,
  ApiKeyList,
  ApiKeyListPortee,
  ApiKeyOp,
  ApiKeyStatus,
  CreatedApiKey,
  CreateApiKeyPayload,
  CreateOpApiKeyPayload,
  UpdateApiKeyPayload,
} from './cles-api.models';

const EMPTY_API_KEY_LIST: ApiKeyList = {
  items: [],
  total: 0,
  nombreActives: 0,
};

@Injectable({ providedIn: 'root' })
export class ClesApiApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;
  private readonly _loadAllKeys = signal(false);

  public readonly internalKeysResource = resource({
    params: () => (this._loadAllKeys() ? true : undefined),
    loader: (): Promise<ApiKeyList> => this.getInternalKeys(),
    defaultValue: EMPTY_API_KEY_LIST,
  });

  public loadAllKeys(): void {
    this._loadAllKeys.set(true);
  }

  public getOpKeys(opId: string): Promise<ApiKeyList> {
    const endpoint = `GET /partners/keys?ownerOpId=${opId}`;
    return firstValueFrom(
      this._httpClient.get<unknown>(this._getApiUrl('partners/keys'), {
        params: { ownerOpId: opId },
      }),
    ).then((body) => readOpPartnerKeyList(body, opId, endpoint));
  }

  public createOpKey(payload: CreateOpApiKeyPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl('partners/keys'),
      method: 'POST',
      body: payload,
    };
  }

  public createInternalKey(payload: CreateApiKeyPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl('partners/keys'),
      method: 'POST',
      body: payload,
    };
  }

  public updateInternalKey(
    id: string,
    payload: UpdateApiKeyPayload,
  ): HttpMutationRequest {
    return {
      url: this._getApiUrl(`partners/keys/${id}`),
      method: 'PATCH',
      body: payload,
    };
  }

  public revokeInternalKey(id: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`partners/keys/${id}/revoke`),
      method: 'POST',
    };
  }

  public revokeOpKey(id: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`partners/keys/${id}/revoke`),
      method: 'POST',
    };
  }

  private getInternalKeys(): Promise<ApiKeyList> {
    return firstValueFrom(
      this._httpClient.get<unknown>(this._getApiUrl('partners/keys')),
    ).then((body) => readApiKeyList(body));
  }
}

/** `POST /partners/keys` renvoie `PartnerKeyCreateResponse` : le secret est le champ `key`. */
export function readCreatedApiKey(body: unknown): CreatedApiKey {
  if (!isRecord(body)) {
    throw new Error('Réponse inattendue de POST /partners/keys');
  }
  const id = readString(body, ['id']);
  const secret = readString(body, ['key']);
  if (!id || !secret) {
    throw new Error('Réponse inattendue de POST /partners/keys');
  }
  return {
    id,
    name: readString(body, ['name']) ?? '',
    secret,
    keyPrefix: readString(body, ['keyPrefix']),
    commentaire: readString(body, ['commentaire']),
    createdAt: readString(body, ['createdAt']),
    createdByName: readString(body, ['createdByName']),
    expiresAt: readString(body, ['expiresAt']),
    scopes: readStringArray(body['scopes']),
  };
}

export function readApiKeyList(
  body: unknown,
  endpoint = 'GET /partners/keys',
): ApiKeyList {
  if (!isRecord(body) || !Array.isArray(body['items'])) {
    throw new Error(`Réponse inattendue de ${endpoint}`);
  }
  const items = body['items'].filter(isRecord).map(readApiKey);
  return {
    items,
    total: readNumber(body['total']) ?? items.length,
    nombreActives:
      readNumber(body['nombreActives']) ??
      items.filter((item) => item.status === API_KEY_STATUS.ACTIVE).length,
  };
}

export function readOpPartnerKeyList(
  body: unknown,
  opId: string,
  endpoint: string,
): ApiKeyList {
  const records = Array.isArray(body)
    ? body.filter(isRecord)
    : isRecord(body) && Array.isArray(body['items'])
      ? body['items'].filter(isRecord)
      : null;
  if (!records) {
    throw new Error(`Réponse inattendue de ${endpoint}`);
  }
  const items = records.map((record) =>
    readApiKey({ ...record, scopes: scopesForOp(record['scopes'], opId) }),
  );
  return {
    items,
    total: items.length,
    nombreActives: items.filter((item) => item.status === API_KEY_STATUS.ACTIVE).length,
  };
}

export function readPartnerKey(body: unknown, endpoint: string): ApiKey {
  if (!isRecord(body)) {
    throw new Error(`Réponse inattendue de ${endpoint}`);
  }
  const key = readApiKey(body);
  if (!key.id) {
    throw new Error(`Réponse inattendue de ${endpoint}`);
  }
  return key;
}

function readApiKey(record: Record<string, unknown>): ApiKey {
  return {
    id: readString(record, ['id']) ?? '',
    name: readString(record, ['name']) ?? '',
    commentaire: readString(record, ['commentaire']),
    keyPrefix: readString(record, ['keyPrefix']) ?? '',
    usage: readString(record, ['usage']) ?? '',
    portee: readPortee(record['portee']),
    scopes: readStringArray(record['scopes']),
    ops: readOps(record['ops']),
    status: readStatus(record['status']),
    createdByUserId: readString(record, ['createdByUserId']),
    createdByName: readString(record, ['createdByName']),
    expiresAt: readString(record, ['expiresAt']),
    revokedByUserId: readString(record, ['revokedByUserId']),
    revokedAt: readString(record, ['revokedAt']),
    lastUsedAt: readString(record, ['lastUsedAt']),
    createdAt: readString(record, ['createdAt']) ?? '',
    updatedAt: readString(record, ['updatedAt']) ?? '',
  };
}

function readPortee(value: unknown): ApiKeyListPortee {
  if (value === API_KEY_LIST_PORTEE.OP_CHOISIS) {
    return API_KEY_LIST_PORTEE.OP_CHOISIS;
  }
  return API_KEY_LIST_PORTEE.TOUS_LES_OP;
}

function readStatus(value: unknown): ApiKeyStatus {
  if (
    value === API_KEY_STATUS.ACTIVE ||
    value === API_KEY_STATUS.EXPIRED ||
    value === API_KEY_STATUS.REVOKED
  ) {
    return value;
  }
  return API_KEY_STATUS.REVOKED;
}

function readOps(value: unknown): ApiKeyOp[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isRecord).map((op) => ({
    siren: readString(op, ['siren']) ?? '',
    nom: readString(op, ['nom']) ?? '',
  }));
}

function scopesForOp(scopes: unknown, opId: string): string[] {
  if (Array.isArray(scopes)) {
    return readStringArray(scopes);
  }
  if (!isRecord(scopes)) {
    return [];
  }
  const own = readStringArray(scopes[opId]);
  const global = readStringArray(scopes['global']);
  return [...new Set([...own, ...global])];
}
