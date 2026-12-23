export const CLARITY_DATALAYER_EVENT = 'clarity';

export const ANALYTICS_EVENT_NAMES = [
  'site_created',
  'site_updated',
  'site_deleted',
  'site_creation_abandoned',
  'site_creation_step1',
  'site_creation_step2',
  'site_creation_step3',
  'site_creation_step4',
  'site_creation_step5',
  'site_verified',
  'site_localised',
  'site_localised_abandoned',
  'verification_blocked',

  'pdl_created',
  'pdl_creation_abandoned',
  'pdl_creation_step1',
  'pdl_creation_step2',
  'pdl_creation_step3',
  'pdl_creation_step4',
  'pdl_consumption_saved',

  'vehicles_consumption_saved',
  'lighting_consumption_saved',

  'form_error_shown',

  'search_no_result',
  'filter_abandoned',

  'help_clicked',
  'contact_clicked',
  'tooltip_opened',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

export const ANALYTICS_MODULES = [
  'sitesBatiments',
  'energiesPdl',
  'flotteVehicules',
  'eclairagePublic',
] as const;

export type AnalyticsModule = (typeof ANALYTICS_MODULES)[number];
