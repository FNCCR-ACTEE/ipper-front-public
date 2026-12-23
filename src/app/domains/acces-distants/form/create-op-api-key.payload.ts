import {
  API_KEY_SCOPE,
  ApiKey,
  ApiKeyScope,
  CreateOpApiKeyPayload,
} from '@domains/admin/cles-api/cles-api.models';
import {
  durationFromExpiry,
  expirationDate,
} from '@domains/admin/cles-api/form/create-api-key.payload';
import { API_KEY_DURATION } from '@domains/admin/cles-api/form/create-api-key.model';
import { CreateOpApiKeyFormModel } from './create-op-api-key.model';

const SCOPE_FIELDS: readonly {
  field: keyof Pick<
    CreateOpApiKeyFormModel,
    'sitesBatiments' | 'energiesPdl' | 'vehicules' | 'eclairagePublic'
  >;
  scope: ApiKeyScope;
}[] = [
  { field: 'sitesBatiments', scope: API_KEY_SCOPE.SITES_BATIMENTS_READ },
  { field: 'energiesPdl', scope: API_KEY_SCOPE.ENERGIES_PDL_READ },
  { field: 'vehicules', scope: API_KEY_SCOPE.FLOTTE_VEHICULES_READ },
  { field: 'eclairagePublic', scope: API_KEY_SCOPE.ECLAIRAGE_PUBLIC_READ },
];

export function opApiKeyFormFromKey(
  key: ApiKey,
  now = new Date(),
): CreateOpApiKeyFormModel {
  const scopes = new Set(key.scopes);
  const duration = durationFromExpiry(key.expiresAt, now);
  return {
    name: key.name,
    comment: key.commentaire ?? '',
    sitesBatiments: scopes.has(API_KEY_SCOPE.SITES_BATIMENTS_READ),
    energiesPdl: scopes.has(API_KEY_SCOPE.ENERGIES_PDL_READ),
    vehicules: scopes.has(API_KEY_SCOPE.FLOTTE_VEHICULES_READ),
    eclairagePublic: scopes.has(API_KEY_SCOPE.ECLAIRAGE_PUBLIC_READ),
    duration: duration === API_KEY_DURATION.NONE ? API_KEY_DURATION.MONTHS_12 : duration,
  };
}

export function opApiKeyScopes(model: CreateOpApiKeyFormModel): ApiKeyScope[] {
  return SCOPE_FIELDS.filter((entry) => model[entry.field]).map((entry) => entry.scope);
}

export function buildOpApiKeyPayload(
  model: CreateOpApiKeyFormModel,
  ownerOpId: string,
  now = new Date(),
): CreateOpApiKeyPayload {
  const scopes = opApiKeyScopes(model);
  const payload: CreateOpApiKeyPayload = {
    name: model.name.trim(),
    ownerOpId,
    scopes,
    expiresAt: expirationDate(model.duration, now) ?? '',
  };
  const comment = model.comment.trim();
  if (comment.length > 0) {
    payload.commentaire = comment;
  }
  return payload;
}
