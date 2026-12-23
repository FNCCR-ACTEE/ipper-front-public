import {
  API_KEY_LIST_PORTEE,
  API_KEY_SCOPE,
  ApiKey,
  ApiKeyScope,
  CreateApiKeyPayload,
  DEFAULT_RATE_LIMIT_PER_MIN,
  UpdateApiKeyPayload,
} from '../cles-api.models';
import {
  API_KEY_DURATION,
  API_KEY_PORTEE,
  ApiKeyDuration,
  CreateApiKeyFormModel,
} from './create-api-key.model';

const SCOPE_FIELDS: readonly {
  field: keyof Pick<
    CreateApiKeyFormModel,
    | 'sitesBatiments'
    | 'energiesPdl'
    | 'vehicules'
    | 'eclairagePublic'
    | 'statistiques'
    | 'importSites'
  >;
  scope: ApiKeyScope;
  globalOnly: boolean;
}[] = [
  {
    field: 'sitesBatiments',
    scope: API_KEY_SCOPE.SITES_BATIMENTS_READ,
    globalOnly: false,
  },
  { field: 'energiesPdl', scope: API_KEY_SCOPE.ENERGIES_PDL_READ, globalOnly: false },
  { field: 'vehicules', scope: API_KEY_SCOPE.FLOTTE_VEHICULES_READ, globalOnly: false },
  {
    field: 'eclairagePublic',
    scope: API_KEY_SCOPE.ECLAIRAGE_PUBLIC_READ,
    globalOnly: false,
  },
  { field: 'statistiques', scope: API_KEY_SCOPE.STATISTIQUES_READ, globalOnly: true },
  { field: 'importSites', scope: API_KEY_SCOPE.SITES_IMPORT_WRITE, globalOnly: true },
];

export function expirationDate(
  duration: ApiKeyDuration,
  now = new Date(),
): string | null {
  if (duration === API_KEY_DURATION.NONE) {
    return null;
  }
  const months = Number(duration);
  const year = now.getUTCFullYear();
  const monthIndex = now.getUTCMonth() + months;
  const day = now.getUTCDate();
  const lastDayOfMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const date = new Date(Date.UTC(year, monthIndex, Math.min(day, lastDayOfMonth)));
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function buildCreateApiKeyPayload(
  model: CreateApiKeyFormModel,
  options: { now?: Date; includeComment: boolean },
): CreateApiKeyPayload {
  const coversAll = model.portee === API_KEY_PORTEE.ALL;
  const scopes = SCOPE_FIELDS.filter(
    (entry) => model[entry.field] && (coversAll || !entry.globalOnly),
  ).map((entry) => entry.scope);

  const payload: CreateApiKeyPayload = {
    name: model.name.trim(),
    portee: coversAll ? API_KEY_LIST_PORTEE.TOUS_LES_OP : API_KEY_LIST_PORTEE.OP_CHOISIS,
    opIds: coversAll ? [] : model.organismes.map((organisme) => organisme.siren),
    scopes,
    expiresAt: expirationDate(model.duration, options.now),
    rateLimitPerMin: DEFAULT_RATE_LIMIT_PER_MIN,
  };
  const comment = model.comment.trim();
  if (options.includeComment && comment.length > 0) {
    payload.commentaire = comment;
  }
  return payload;
}

export function buildUpdateApiKeyPayload(
  model: CreateApiKeyFormModel,
  options: { includeComment: boolean },
): UpdateApiKeyPayload {
  const created = buildCreateApiKeyPayload(model, options);
  const payload: UpdateApiKeyPayload = {
    name: created.name,
    portee: created.portee,
    opIds: created.opIds,
    scopes: created.scopes,
  };
  if (created.commentaire) {
    payload.commentaire = created.commentaire;
  }
  return payload;
}

export function formModelFromApiKey(
  key: ApiKey,
  now = new Date(),
): CreateApiKeyFormModel {
  const scopes = new Set(key.scopes);
  const selected = key.portee === API_KEY_LIST_PORTEE.OP_CHOISIS;
  return {
    name: key.name,
    comment: key.commentaire ?? '',
    portee: selected ? API_KEY_PORTEE.SELECTED : API_KEY_PORTEE.ALL,
    organismes: key.ops
      .filter((op) => op.siren.trim().length > 0)
      .map((op) => ({ siren: op.siren, nom: op.nom.trim() || op.siren })),
    sitesBatiments: scopes.has(API_KEY_SCOPE.SITES_BATIMENTS_READ),
    energiesPdl: scopes.has(API_KEY_SCOPE.ENERGIES_PDL_READ),
    vehicules: scopes.has(API_KEY_SCOPE.FLOTTE_VEHICULES_READ),
    eclairagePublic: scopes.has(API_KEY_SCOPE.ECLAIRAGE_PUBLIC_READ),
    statistiques: selected ? false : scopes.has(API_KEY_SCOPE.STATISTIQUES_READ),
    importSites: selected ? false : scopes.has(API_KEY_SCOPE.SITES_IMPORT_WRITE),
    duration: durationFromExpiry(key.expiresAt, now),
  };
}

export function durationFromExpiry(
  expiresAt: string | null,
  now = new Date(),
): ApiKeyDuration {
  if (!expiresAt) {
    return API_KEY_DURATION.NONE;
  }
  const expiry = new Date(expiresAt);
  if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= now.getTime()) {
    return API_KEY_DURATION.MONTHS_12;
  }
  const months =
    (expiry.getUTCFullYear() - now.getUTCFullYear()) * 12 +
    (expiry.getUTCMonth() - now.getUTCMonth());
  if (months <= 4) {
    return API_KEY_DURATION.MONTHS_3;
  }
  if (months <= 9) {
    return API_KEY_DURATION.MONTHS_6;
  }
  return API_KEY_DURATION.MONTHS_12;
}
