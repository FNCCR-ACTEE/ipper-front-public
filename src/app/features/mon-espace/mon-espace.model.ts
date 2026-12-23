import type { ObjectValues } from '@shared/tools/tools';

export const MON_ESPACE_TABS = {
  PROFIL: 'profil',
  ORGANISME: 'organisme',
} as const;
export type MonEspaceTab = ObjectValues<typeof MON_ESPACE_TABS>;
