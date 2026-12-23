import type { ObjectValues } from '@shared/tools/tools';

export const PERIOD_VIEW = {
  ANNUELLE: 'annuelle',
  MENSUELLE: 'mensuelle',
} as const;

export type PeriodView = ObjectValues<typeof PERIOD_VIEW>;
