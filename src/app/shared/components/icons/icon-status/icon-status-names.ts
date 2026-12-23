// 🚀 Types des icônes de statut disponibles
export const ICON_STATUS_NAMES = [
  'missing',
  'verified',
  'pending',
  'verified-inactive',
] as const;

export type IconStatusName = (typeof ICON_STATUS_NAMES)[number];
