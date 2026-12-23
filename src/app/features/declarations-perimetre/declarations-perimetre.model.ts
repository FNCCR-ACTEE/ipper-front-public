import type { ObjectValues } from '@shared/tools/tools';

export const DECLARATIONS_PERIMETRE_TABS = {
  VERIFICATIONS: 'verifications',
  IMPORT: 'import-hors-plateforme',
} as const;
export type DeclarationsPerimetreTab = ObjectValues<typeof DECLARATIONS_PERIMETRE_TABS>;
