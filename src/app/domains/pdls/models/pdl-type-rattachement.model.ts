import type { ObjectValues } from '@shared/tools/tools';

export const TYPE_RATTACHEMENT = {
  SITES_BATIMENTS: 'sites_batiments',
  ARMOIRE_ECLAIRAGE: 'armoire_eclairage',
} as const;

export type TypeRattachement = ObjectValues<typeof TYPE_RATTACHEMENT>;

export const TYPE_RATTACHEMENT_LABELS: Record<TypeRattachement, string> = {
  [TYPE_RATTACHEMENT.SITES_BATIMENTS]: 'Sites & bâtiments',
  [TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE]: 'Éclairage public',
};
