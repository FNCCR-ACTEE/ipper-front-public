import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { ObjectValues } from '@shared/tools/tools';
import { TypeDistribution } from './pdl-type-distribution.model';

/**
 * Catégories d'énergie principales (affichées au premier écran)
 * - 4 catégories "Réseau de distribution" (sélectionnables directement)
 * - 3 catégories "Hors-réseau" (ouvrent une sous-liste)
 */
export const ENERGIE_CATEGORY = {
  // Réseau de distribution (sélection directe)
  ELECTRICITE: 'electricite',
  GAZ_NATUREL: 'gaz_reseau',
  RCU: 'rcu',
  RFU: 'rfu',
  // Hors-réseau (catégories parentes avec sous-énergies)
  BOIS: 'bois',
  GAZ_HORS_RESEAU: 'gaz',
  FIOUL_CHARBON: 'fioul_charbon',
  EAU: 'eau',
} as const;

export type EnergieCategory = ObjectValues<typeof ENERGIE_CATEGORY> | string;

export type TypeEnergieUnite = SelectOption;

export interface TypeEnergie {
  id: string;
  category: EnergieCategory;
  canBeCommunicating: boolean;
  withPdlNumberVerification: boolean;
  code: string;
  label: string;
  typeReseau: TypeDistribution;
  iconName: IconEnergyName;
  units: TypeEnergieUnite[];
  defaultUnit: string | null;
}
