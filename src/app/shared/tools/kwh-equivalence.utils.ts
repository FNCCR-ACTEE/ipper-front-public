import { getUnitLabel } from '@shared/tools/units.utils';

/** Infobulle de l'option kWh quand l'arrêté ne donne aucun facteur (GNL en m³). */
export const KWH_CONVERSION_IMPOSSIBLE_HINT = 'conversion impossible';

/** Gaz réseau saisi en kWh PCS, compté en kWh PCI. */
export const GAZ_NATUREL = 'gaz_naturel';

export const RESEAU_CHALEUR = 'rcu';
export const RESEAU_FROID = 'rfu';

export const KWH_PCS = 'kWh PCS';
export const KWH_PCI = 'kWh PCI';

/** Eau : pas d'équivalence kWh, le menu d'unité ne doit pas apparaître. */
export const EAU = 'eau';

/** Charbon forcé en kWh : pas de coefficient, pas d'infobulle. */
export const COAL_ENERGY_TYPES = new Set(['charbon_agglomeres_briquettes']);

/**
 * Nom court utilisé dans « 1 {unité} de {énergie} = {facteur} kWh ».
 * Les libellés catalogue (« Bois - plaquettes d'industrie », « Gaz propane »…)
 * ne sont pas ceux de l'infobulle.
 */
const TOOLTIP_ENERGY_NAME: Record<string, string> = {
  fioul_domestique: 'fioul',
  propane: 'propane',
  butane: 'butane',
  bois_buches: 'bûches',
  plaquettes_industrie: 'plaquettes',
  plaquettes_forestieres: 'plaquettes',
  pellets: 'granulés',
  gaz_naturel_liquefie: 'GNL',
};

/** Unité au singulier dans la phrase du coefficient. */
const SENTENCE_UNIT: Record<string, string> = {
  litre: 'L',
  kg: 'kg',
  m3: 'm³',
  stere: 'stère',
  kwh: 'kWh',
};

/** Libellé de l'axe du graphique. */
const AXIS_UNIT_LABEL: Record<string, string> = {
  litre: 'Litres',
  kg: 'kg',
  m3: 'm³',
  stere: 'Stères',
  kwh: 'kWh',
};

export function isKwhUnit(unit: string | null | undefined): boolean {
  return unit?.trim().toLowerCase() === 'kwh';
}

/** Gaz réseau saisi en kWh : la facture est en kWh PCS. */
export function isGazPcsInput(
  typeEnergie: string | null | undefined,
  unit: string | null | undefined,
): boolean {
  return typeEnergie === GAZ_NATUREL && isKwhUnit(unit);
}

/**
 * Pas d'équivalence kWh : électricité, eau, charbon, ou énergie livrée déjà saisie en kWh.
 */
export function isEquivalenceExcluded(
  typeEnergie: string,
  unit: string,
  isLivraison: boolean,
): boolean {
  return (
    typeEnergie === 'electricite' ||
    typeEnergie === EAU ||
    COAL_ENERGY_TYPES.has(typeEnergie) ||
    (isLivraison && isKwhUnit(unit))
  );
}

/** Unité du kWh réglementaire. Le gaz en kWh PCS devient du kWh PCI. */
export function equivalenceUnit(typeEnergie: string, unit: string): string {
  return isGazPcsInput(typeEnergie, unit) ? KWH_PCI : 'kWh';
}

/** Unité affichée de la valeur saisie. Le gaz en kWh reste en kWh PCS. */
export function displayUnit(typeEnergie: string, unit: string): string {
  if (isGazPcsInput(typeEnergie, unit)) {
    return KWH_PCS;
  }
  return getUnitLabel(unit);
}

export function axisUnitLabel(unitCode: string | null | undefined): string {
  if (!unitCode) {
    return '';
  }
  return AXIS_UNIT_LABEL[unitCode] ?? getUnitLabel(unitCode);
}

export function formatEquivalenceFactor(value: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 }).format(value);
}

export function kwhEquivalenceTooltip(
  typeEnergie: string,
  unit: string,
  coefficient: number,
  energyLabel = '',
): string {
  const factor = formatEquivalenceFactor(coefficient);

  if (isGazPcsInput(typeEnergie, unit)) {
    return `Vos relevés sont en kWh PCS. La réglementation compte en kWh PCI.<br><br>1 kWh PCS = ${factor} kWh PCI.`;
  }

  if (typeEnergie === RESEAU_CHALEUR) {
    return `Vos relevés sont en kWh. La réglementation compte en kWh PCI.<br><br>1 kWh de réseau de chaleur = ${factor} kWh.`;
  }

  if (typeEnergie === RESEAU_FROID) {
    return `Vos relevés sont en kWh. La réglementation compte en kWh PCI.<br><br>1 kWh de réseau de froid = ${factor} kWh.`;
  }

  const unitLabel = SENTENCE_UNIT[unit] ?? getUnitLabel(unit);
  const mapped = TOOLTIP_ENERGY_NAME[typeEnergie];
  const energy =
    mapped ??
    (energyLabel.length > 0
      ? `${energyLabel.charAt(0).toLocaleLowerCase('fr-FR')}${energyLabel.slice(1)}`
      : typeEnergie);
  return `1 ${unitLabel} de ${energy} = ${factor} kWh (coefficient de l’arrêté tertiaire).`;
}
