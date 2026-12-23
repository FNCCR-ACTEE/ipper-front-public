import {
  API_KEY_DURATION,
  ApiKeyDuration,
} from '@domains/admin/cles-api/form/create-api-key.model';

export const OP_API_KEY_DURATIONS = [
  { value: API_KEY_DURATION.MONTHS_3, label: '3 mois' },
  { value: API_KEY_DURATION.MONTHS_6, label: '6 mois' },
  { value: API_KEY_DURATION.MONTHS_12, label: '12 mois' },
] as const;

export type OpApiKeyDuration = Exclude<ApiKeyDuration, 'none'>;

export interface CreateOpApiKeyFormModel {
  name: string;
  comment: string;
  sitesBatiments: boolean;
  energiesPdl: boolean;
  vehicules: boolean;
  eclairagePublic: boolean;
  duration: OpApiKeyDuration;
}

export const EMPTY_CREATE_OP_API_KEY_MODEL: CreateOpApiKeyFormModel = {
  name: '',
  comment: '',
  sitesBatiments: false,
  energiesPdl: false,
  vehicules: false,
  eclairagePublic: false,
  duration: API_KEY_DURATION.MONTHS_12,
};
