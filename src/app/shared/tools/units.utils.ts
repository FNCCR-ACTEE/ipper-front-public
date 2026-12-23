/**
 * Libellés d'affichage des unités de mesure renvoyées par l'API
 * (`unit` / `unite` des PDL, livraisons, consommations et KPI).
 */
export const UNIT_LABELS: Record<string, string> = {
  kwh: 'kWh',
  litre: 'L',
  m3: 'm³',
  kg: 'kg',
  stere: 'Stères',
};

export function getUnitLabel(unit: string | null | undefined): string {
  if (!unit) {
    return '';
  }
  return UNIT_LABELS[unit] ?? unit;
}
