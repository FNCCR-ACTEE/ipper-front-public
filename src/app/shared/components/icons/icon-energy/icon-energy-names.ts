// 🚀 Types des icônes d'énergie disponibles
export const ICON_ENERGY_NAMES = [
  'coal',
  'district-cooling',
  'district-heating',
  'electricty',
  'fuel-generic',
  'fuel',
  'fuel-others',
  'gaz-butane',
  'gaz-gnl',
  'gaz-natural',
  'gaz-propane',
  'gaz-generic',
  'wood-chips-forest',
  'wood-chips-industry',
  'wood-generic',
  'wood-logs',
  'wood-pellets',
  'vehicle-diesel',
  'vehicle-electric',
  'vehicle-gas',
  'vehicle-gnr',
  'bright-spots-conso',
  'bright-spots',
  'water',
] as const;

export type IconEnergyName = (typeof ICON_ENERGY_NAMES)[number];
