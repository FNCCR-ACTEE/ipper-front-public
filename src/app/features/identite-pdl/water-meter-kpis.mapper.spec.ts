import { describe, expect, it } from 'vitest';
import { buildWaterMeterKpis } from './water-meter-kpis.mapper';

describe('buildWaterMeterKpis', () => {
  it('should show the last entered year in m³ and the last entry', () => {
    const kpis = buildWaterMeterKpis(
      {
        anneeDerniereConsommation: {
          annee: 2025,
          quantite: 2590,
          unite: 'm3',
          du: '2025-01-01',
          au: '2025-12-31',
        },
        derniereDonnee: {
          annee: 2025,
          quantite: 2590,
          saisieUserName: 'A. Kostanov',
          saisieAt: '2027-01-15T10:00:00Z',
        },
        repartitionParSite: [],
      },
      'fr-FR',
      2026,
    );

    expect(kpis.currentYear).toBe(2025);
    expect(kpis.cards).toEqual([
      {
        id: 'consumption',
        title: 'Consommation 2025',
        value: 2590,
        displayValue: '2\u202f590 m³',
        unit: '',
        footer: 'du 01/01/2025 au 31/12/2025',
      },
      {
        id: 'last-reading',
        title: 'Dernière donnée',
        value: 2025,
        displayValue: '2025',
        unit: '',
        footer: 'Saisie annuelle réalisée le 15/01/2027',
      },
    ]);
  });

  it('should have no card when nothing was entered', () => {
    const kpis = buildWaterMeterKpis(
      { anneeDerniereConsommation: null, derniereDonnee: null, repartitionParSite: [] },
      'fr-FR',
      2026,
    );

    expect(kpis.cards).toEqual([]);
    expect(kpis.currentYear).toBe(2026);
  });
});
