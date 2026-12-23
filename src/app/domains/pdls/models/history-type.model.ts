import { ObjectValues } from '@shared/tools/tools';

export const HISTORY_TYPE = {
  TELERELEVE: 'telereleve',
  CONSOMMATION: 'consommation',
  LIVRAISON: 'livraison',
} as const;
export type HistoryType = ObjectValues<typeof HISTORY_TYPE>;
