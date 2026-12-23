import {
  isGazPcsInput,
  RESEAU_CHALEUR,
  RESEAU_FROID,
} from '@shared/tools/kwh-equivalence.utils';

/** Gaz : bascule PCS/PCI. Réseau : kWh d'énergie finale, sans bascule. */
export type EnergieFinaleKind = 'gaz' | 'reseau' | 'none';

export function energieFinaleKind(
  typeEnergie: string | null | undefined,
  unit: string | null | undefined,
): EnergieFinaleKind {
  if (isGazPcsInput(typeEnergie, unit)) {
    return 'gaz';
  }
  if (typeEnergie === RESEAU_CHALEUR || typeEnergie === RESEAU_FROID) {
    return 'reseau';
  }
  return 'none';
}

/**
 * Valeur saisie × facteur, pour une ligne qui n'est pas la valeur retenue
 * (écartée ou en conflit). La valeur retenue s'affiche via `quantiteKwh`.
 */
export function energieFinale(
  value: number | null,
  facteurKwh: number | null | undefined,
): number | null {
  if (value === null) {
    return null;
  }
  if (typeof facteurKwh !== 'number') {
    return null;
  }
  return value * facteurKwh;
}
