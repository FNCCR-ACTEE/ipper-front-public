export const API_KEY_FORM_MODE = {
  CREATE: 'create',
  EDIT: 'edit',
  RENEW: 'renew',
} as const;

export type ApiKeyFormMode = (typeof API_KEY_FORM_MODE)[keyof typeof API_KEY_FORM_MODE];

export const API_KEY_PORTEE = {
  ALL: 'all',
  SELECTED: 'selected',
} as const;

export type ApiKeyPortee = (typeof API_KEY_PORTEE)[keyof typeof API_KEY_PORTEE];

export const API_KEY_DURATION = {
  MONTHS_3: '3',
  MONTHS_6: '6',
  MONTHS_12: '12',
  NONE: 'none',
} as const;

export type ApiKeyDuration = (typeof API_KEY_DURATION)[keyof typeof API_KEY_DURATION];

export interface SelectedOrganisme {
  siren: string;
  nom: string;
}

export interface CreateApiKeyFormModel {
  name: string;
  comment: string;
  portee: ApiKeyPortee;
  organismes: SelectedOrganisme[];
  sitesBatiments: boolean;
  energiesPdl: boolean;
  vehicules: boolean;
  eclairagePublic: boolean;
  statistiques: boolean;
  importSites: boolean;
  duration: ApiKeyDuration;
}

export const EMPTY_CREATE_API_KEY_MODEL: CreateApiKeyFormModel = {
  name: '',
  comment: '',
  portee: API_KEY_PORTEE.ALL,
  organismes: [],
  sitesBatiments: false,
  energiesPdl: false,
  vehicules: false,
  eclairagePublic: false,
  statistiques: false,
  importSites: false,
  duration: API_KEY_DURATION.MONTHS_12,
};
