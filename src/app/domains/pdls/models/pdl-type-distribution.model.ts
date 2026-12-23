import { ObjectValues } from '@shared/tools/tools';

export const TYPE_DISTRIBUTION = {
  RESEAU_DE_DISTRIBUTION: 'Réseau de distribution',
  HORS_RESEAU: 'Hors-réseau',
  EAU: 'Eau',
} as const;

export type TypeDistribution = ObjectValues<typeof TYPE_DISTRIBUTION> | string;
