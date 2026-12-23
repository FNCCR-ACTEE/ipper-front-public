import {
  CONSOMMATION_ANNUAL_STATUS,
  ConsommationAnnualResponse,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { MONTH_OPTIONS } from '@domains/consommations-pdl/consommations-pdl.utils';
import { getChartYearStyle } from '@features/consommation-pdl/model/chart-year.styles';
import { ConsommationUtils } from './consommation-pdl.utils';

const monthLabel = (value: number): string =>
  MONTH_OPTIONS.find((option) => option.value === value)?.label ?? '';

const annualConsommation = (
  overrides: Partial<ConsommationAnnualResponse>,
): ConsommationAnnualResponse => ({
  annee: 2021,
  quantite: 1,
  statut: CONSOMMATION_ANNUAL_STATUS.FILLED,
  moisManquants: [],
  moisEnConflit: [],
  ...overrides,
});

describe('ConsommationUtils', () => {
  describe('formatConsommation', () => {
    it('should format a number with the fr-FR thousands separator', () => {
      // U+202F (espace fine insécable) est le séparateur de milliers de la locale fr-FR
      expect(ConsommationUtils.formatConsommation(1234567)).toBe('1 234 567');
    });

    it('should round to zero fraction digits', () => {
      expect(ConsommationUtils.formatConsommation(1234.89)).toBe('1 235');
    });

    it('should format zero', () => {
      expect(ConsommationUtils.formatConsommation(0)).toBe('0');
    });
  });

  describe('statusTag', () => {
    it('should return the badge configuration of each status', () => {
      expect(
        ConsommationUtils.statusTag(CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR),
      ).toEqual({
        label: 'En cours',
        color: 'var(--neutral-alpha-10)',
        icon: 'time',
        tooltip: null,
      });
      expect(ConsommationUtils.statusTag(CONSOMMATION_ANNUAL_STATUS.FILLED)).toEqual({
        label: 'Complète',
        color: 'var(--signal-success-alpha-20)',
        icon: 'checkmark',
        tooltip: null,
      });
      expect(
        ConsommationUtils.statusTag(CONSOMMATION_ANNUAL_STATUS.MISSING_DATA),
      ).toEqual({
        label: 'Données manquantes',
        color: 'var(--signal-error-85)',
        icon: 'warning-triangle',
        tooltip: null,
      });
    });

    it('should return the conflict badge with its tooltip', () => {
      expect(ConsommationUtils.statusTag(CONSOMMATION_ANNUAL_STATUS.CONFLICT)).toEqual({
        label: 'Conflit',
        color: 'var(--signal-warning-75)',
        icon: 'warning-round',
        tooltip:
          "Voir l'historique des consommations en vue mensuelle pour plus de détails " +
          'et pour résoudre le(s) conflit(s).',
      });
    });
  });

  describe('getMonthLabel', () => {
    it('should return the label for a known month value', () => {
      expect(ConsommationUtils.getMonthLabel(1)).toBe(monthLabel(1));
      expect(ConsommationUtils.getMonthLabel(12)).toBe(monthLabel(12));
    });

    it('should return an empty string for an unknown month value', () => {
      expect(ConsommationUtils.getMonthLabel(0)).toBe('');
      expect(ConsommationUtils.getMonthLabel(99)).toBe('');
    });
  });

  describe('monthNames', () => {
    it('should return an empty string for an empty array', () => {
      expect(ConsommationUtils.monthNames([])).toBe('');
    });

    it('should return the single month label without separator', () => {
      expect(ConsommationUtils.monthNames([3])).toBe(monthLabel(3));
    });

    it('should join two months with "et"', () => {
      expect(ConsommationUtils.monthNames([1, 2])).toBe(
        `${monthLabel(1)} et ${monthLabel(2)}`,
      );
    });

    it('should join the last month with "et" and the others with commas', () => {
      expect(ConsommationUtils.monthNames([1, 2, 3])).toBe(
        `${monthLabel(1)}, ${monthLabel(2)} et ${monthLabel(3)}`,
      );
    });

    it('should ignore unknown month values', () => {
      expect(ConsommationUtils.monthNames([1, 99])).toBe(monthLabel(1));
    });
  });

  describe('detailLabel', () => {
    it('should list the remaining months of the current year', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({
          statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
          moisManquants: [11, 12],
        }),
        'Enedis',
      );
      expect(label).toBe(`${monthLabel(11)} et ${monthLabel(12)} sont à remplir`);
    });

    it('should return a fallback message for a current year without remaining months', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({ statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR }),
        'Enedis',
      );
      expect(label).toBe('Aucun mois restant dans l’année');
    });

    it('should list the missing months of an incomplete year', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({
          statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
          moisManquants: [5],
        }),
        'Enedis',
      );
      expect(label).toBe(`${monthLabel(5)} : données manquantes`);
    });

    it('should ignore the conflicting months when data is also missing', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({
          statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
          moisManquants: [5],
          moisEnConflit: [3],
        }),
        'Enedis',
      );
      expect(label).toBe(`${monthLabel(5)} : données manquantes`);
    });

    it('should drop the separator when the API reports missing data without months', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({ statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA }),
        'Enedis',
      );
      expect(label).toBe('Données manquantes');
    });

    it('should drop the separator when the API reports a conflict without months', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({ statut: CONSOMMATION_ANNUAL_STATUS.CONFLICT }),
        'GRDF',
      );
      expect(label).toBe('Conflit GRDF');
    });

    it('should list the conflicting months and the distributor of a conflict year', () => {
      const label = ConsommationUtils.detailLabel(
        annualConsommation({
          statut: CONSOMMATION_ANNUAL_STATUS.CONFLICT,
          moisEnConflit: [6, 7, 9],
        }),
        'Enedis',
      );
      expect(label).toBe(
        `${monthLabel(6)}, ${monthLabel(7)} et ${monthLabel(9)} : conflit Enedis`,
      );
    });

    it('should return a dash for a filled year', () => {
      const label = ConsommationUtils.detailLabel(annualConsommation({}), 'Enedis');
      expect(label).toBe('-');
    });
  });

  describe('withDePreposition', () => {
    it('should elide before a vowel', () => {
      expect(ConsommationUtils.withDePreposition('Électricité')).toBe("d'électricité");
    });

    it('should keep "de" before a consonant', () => {
      expect(ConsommationUtils.withDePreposition('Gaz naturel')).toBe('de gaz naturel');
    });
  });

  describe('buildComparaisonTitle', () => {
    it('should interpolate energy type and unit', () => {
      expect(ConsommationUtils.buildComparaisonTitle('Électricité', 'kWh')).toBe(
        "Comparaison de la consommation annuelle d'électricité (en kWh)",
      );
    });
  });

  describe('resolveAnnualStatus', () => {
    it('should reclassify the current year when a past month is missing', () => {
      const resolved = ConsommationUtils.resolveAnnualStatus(
        annualConsommation({
          annee: 2026,
          statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
          moisManquants: [1, 2, 3, 4, 5, 6, 7, 9],
        }),
        9,
      );

      expect(resolved.statut).toBe(CONSOMMATION_ANNUAL_STATUS.MISSING_DATA);
      expect(ConsommationUtils.detailLabel(resolved, 'Enedis')).toBe(
        `${[1, 2, 3, 4, 5, 6].map(monthLabel).join(', ')} et ${monthLabel(7)} : données manquantes`,
      );
    });

    it('should keep the current year in progress when only the current month is empty', () => {
      const item = annualConsommation({
        statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
        moisManquants: [9, 10, 11, 12],
      });

      expect(ConsommationUtils.resolveAnnualStatus(item, 9)).toBe(item);
    });
  });

  describe('isMissingDataStatus', () => {
    it('should be true only for incomplete years', () => {
      expect(
        ConsommationUtils.isMissingDataStatus(CONSOMMATION_ANNUAL_STATUS.MISSING_DATA),
      ).toBe(true);
      expect(
        ConsommationUtils.isMissingDataStatus(CONSOMMATION_ANNUAL_STATUS.FILLED),
      ).toBe(false);
      expect(
        ConsommationUtils.isMissingDataStatus(CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR),
      ).toBe(false);
      expect(
        ConsommationUtils.isMissingDataStatus(CONSOMMATION_ANNUAL_STATUS.CONFLICT),
      ).toBe(false);
    });
  });

  describe('getChartYearStyle', () => {
    it('should map 2021 to sky-blue and cycle after 2029', () => {
      expect(getChartYearStyle(2021).colorToken).toBe('other-sky-blue');
      expect(getChartYearStyle(2022).colorToken).toBe('other-camel');
      expect(getChartYearStyle(2030).colorToken).toBe('other-sky-blue');
    });
  });

  describe('buildTooltipHtml', () => {
    const tokens = {
      textPrimary: '#1a1a1a',
      textContrast: '#fff',
      error85: '#fec7be',
      warning75: '#fedc83',
    };

    it('should show year and total for a complete year', () => {
      const html = ConsommationUtils.buildTooltipHtml(
        2021,
        12432,
        'kWh',
        null,
        '#a4daf6',
        tokens,
      );
      expect(html).toContain('2021 : 12');
      expect(html).toContain('kWh');
      expect(html).not.toContain('Données manquantes');
    });

    it('should add the missing-data badge and history hint', () => {
      const html = ConsommationUtils.buildTooltipHtml(
        2022,
        4432,
        'kWh',
        CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
        '#c09b6f',
        tokens,
      );
      expect(html).toContain('Données manquantes');
      expect(html).toContain("Voir l'historique des consommations.");
    });

    it('should add the conflict badge and history hint', () => {
      const html = ConsommationUtils.buildTooltipHtml(
        2024,
        8022,
        'kWh',
        CONSOMMATION_ANNUAL_STATUS.CONFLICT,
        '#8fa766',
        tokens,
      );
      expect(html).toContain('Conflit');
      expect(html).toContain(tokens.warning75);
      expect(html).toContain("Voir l'historique des consommations.");
    });
  });

  describe('toAnnualTableRows', () => {
    it('should return an empty list for an empty response', () => {
      expect(ConsommationUtils.toAnnualTableRows([])).toEqual([]);
    });

    it('should wrap each item and sort the years in descending order', () => {
      const items = [
        annualConsommation({ annee: 2022 }),
        annualConsommation({ annee: 2024 }),
        annualConsommation({ annee: 2023 }),
      ];

      const rows = ConsommationUtils.toAnnualTableRows(items);

      expect(rows.map((row) => row.id)).toEqual(['2024', '2023', '2022']);
      expect(rows[0].data).toBe(items[1]);
    });

    it('should not mutate the source list', () => {
      const items = [
        annualConsommation({ annee: 2022 }),
        annualConsommation({ annee: 2024 }),
      ];

      ConsommationUtils.toAnnualTableRows(items);

      expect(items.map((item) => item.annee)).toEqual([2022, 2024]);
    });

    it('should show a current year with a past missing month as missing data', () => {
      const item = annualConsommation({
        annee: 2026,
        statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
        moisManquants: [1, 9],
      });

      const [row] = ConsommationUtils.toAnnualTableRows([item], 9);

      expect(row.data.statut).toBe(CONSOMMATION_ANNUAL_STATUS.MISSING_DATA);
      expect(row.data.moisManquants).toEqual([1]);
      expect(item.statut).toBe(CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR);
    });
  });

  describe('toAnnualChartData', () => {
    it('should map annual items to combo-chart bars', () => {
      const items = [annualConsommation({ annee: 2021, quantite: 12432 })];

      expect(ConsommationUtils.toAnnualChartData(items)).toEqual([
        {
          category: '2021',
          barSerie: 12432,
          lineSerie: 0,
          barItemColor: 'other-sky-blue',
        },
      ]);
    });

    it('should sort the years in ascending order', () => {
      const items = [
        annualConsommation({ annee: 2023 }),
        annualConsommation({ annee: 2021 }),
        annualConsommation({ annee: 2022 }),
      ];

      expect(
        ConsommationUtils.toAnnualChartData(items).map((bar) => bar.category),
      ).toEqual(['2021', '2022', '2023']);
    });

    it('should not mutate the source list', () => {
      const items = [
        annualConsommation({ annee: 2023 }),
        annualConsommation({ annee: 2021 }),
      ];

      ConsommationUtils.toAnnualChartData(items);

      expect(items.map((item) => item.annee)).toEqual([2023, 2021]);
    });
  });

  describe('toAnnualChartCategoryAlerts', () => {
    it('should list only the years with missing data', () => {
      const items = [
        annualConsommation({ annee: 2021 }),
        annualConsommation({
          annee: 2022,
          statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
          moisManquants: [3],
        }),
        annualConsommation({
          annee: 2024,
          statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
          moisManquants: [6],
        }),
      ];

      expect(ConsommationUtils.toAnnualChartCategoryAlerts(items, 6)).toEqual(['2022']);
    });

    it('should flag a current year once a past month is missing', () => {
      const items = [
        annualConsommation({
          annee: 2026,
          statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
          moisManquants: [6],
        }),
      ];

      expect(ConsommationUtils.toAnnualChartCategoryAlerts(items, 9)).toEqual(['2026']);
    });
  });

  describe('toAnnualChartCategoryConflicts', () => {
    it('should list only the conflicting years', () => {
      const items = [
        annualConsommation({
          annee: 2022,
          statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
          moisManquants: [3],
        }),
        annualConsommation({
          annee: 2023,
          statut: CONSOMMATION_ANNUAL_STATUS.CONFLICT,
          moisEnConflit: [6],
        }),
      ];

      expect(ConsommationUtils.toAnnualChartCategoryConflicts(items)).toEqual(['2023']);
    });
  });

  describe('formatAnnualChartTooltip', () => {
    const items = [
      annualConsommation({
        annee: 2022,
        quantite: 4432,
        statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
        moisManquants: [3],
      }),
    ];

    it('should return an empty string when the hovered bar is missing', () => {
      expect(ConsommationUtils.formatAnnualChartTooltip([], items, 'kWh')).toBe('');
    });

    it('should return an empty string when the hovered year is unknown', () => {
      expect(
        ConsommationUtils.formatAnnualChartTooltip(
          [{ seriesIndex: 0, name: '1999', value: 0 }],
          items,
          'kWh',
        ),
      ).toBe('');
    });

    it('should include the missing-data content for an incomplete year', () => {
      const html = ConsommationUtils.formatAnnualChartTooltip(
        [{ seriesIndex: 0, name: '2022', value: 4432 }],
        items,
        'kWh',
      );
      expect(html).toContain('2022 :');
      expect(html).toContain('Données manquantes');
    });

    it('should flag a current year whose past months are missing', () => {
      const html = ConsommationUtils.formatAnnualChartTooltip(
        [{ seriesIndex: 0, name: '2026', value: 100 }],
        [
          annualConsommation({
            annee: 2026,
            quantite: 100,
            statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
            moisManquants: [1, 9],
          }),
        ],
        'kWh',
        9,
      );

      expect(html).toContain('Données manquantes');
    });
  });

  describe('buildComparaisonMensuelleTitle', () => {
    it('should build the monthly comparison title', () => {
      expect(ConsommationUtils.buildComparaisonMensuelleTitle('Électricité')).toBe(
        "Comparaison de la consommation mensuelle d'électricité par année",
      );
    });
  });

  describe('getDefaultVisibleComparaisonYears', () => {
    it('should return the three latest years from 2021', () => {
      expect(ConsommationUtils.getDefaultVisibleComparaisonYears(2026)).toEqual([
        2024, 2025, 2026,
      ]);
      expect(ConsommationUtils.getDefaultVisibleComparaisonYears(2022)).toEqual([
        2021, 2022,
      ]);
    });
  });

  describe('buildComparaisonMensuelleSeries', () => {
    it('should aggregate consommations by year and month', () => {
      const series = ConsommationUtils.buildComparaisonMensuelleSeries(
        [
          { id: '1', annee: 2024, mois: 1, consommationFinale: 100 } as never,
          { id: '2', annee: 2024, mois: 1, consommationFinale: 50 } as never,
          { id: '3', annee: 2024, mois: 3, consommationFinale: 200 } as never,
        ],
        { currentYear: 2024 },
      );

      const year2024 = series.find((entry) => entry.year === 2024);
      expect(year2024?.values[0]).toBe(150);
      expect(year2024?.values[1]).toBeNull();
      expect(year2024?.values[2]).toBe(200);
    });

    it('should ignore months without consommation finale', () => {
      const series = ConsommationUtils.buildComparaisonMensuelleSeries(
        [
          { id: '1', annee: 2024, mois: 1, consommationFinale: null } as never,
          { id: '2', annee: 2024, mois: 2, consommationFinale: null } as never,
          { id: '3', annee: 2024, mois: 2, consommationFinale: 80 } as never,
        ],
        { currentYear: 2024 },
      );

      const year2024 = series.find((entry) => entry.year === 2024);
      expect(year2024?.values[0]).toBeNull();
      expect(year2024?.values[1]).toBe(80);
    });
  });

  describe('formatComparaisonMensuelleSeriesLabel', () => {
    const context = { currentYear: 2026, currentMonth: 8 };

    it('should label future months of the current year', () => {
      expect(
        ConsommationUtils.formatComparaisonMensuelleSeriesLabel(
          2026,
          null,
          'kWh',
          8,
          context,
        ),
      ).toBe('2026 : année en cours');
    });

    it('should label missing past data', () => {
      expect(
        ConsommationUtils.formatComparaisonMensuelleSeriesLabel(
          2024,
          null,
          'kWh',
          3,
          context,
        ),
      ).toBe('2024 : pas de données');
    });

    it('should format values with unit', () => {
      expect(
        ConsommationUtils.formatComparaisonMensuelleSeriesLabel(
          2025,
          4256,
          'kWh',
          8,
          context,
        ),
      ).toBe('2025 : 4 256 kWh');
    });
  });

  describe('formatComparaisonMensuelleTooltip', () => {
    it('should list all visible years in descending order', () => {
      const html = ConsommationUtils.formatComparaisonMensuelleTooltip(
        [
          { axisValue: 'aout', seriesName: '2025', value: 4256 },
          { axisValue: 'aout', seriesName: '2026', value: null },
        ],
        'kWh',
        { currentYear: 2026, currentMonth: 8 },
        [2024, 2025, 2026],
      );

      expect(html).toContain('Août');
      expect(html.indexOf('2026')).toBeLessThan(html.indexOf('2025'));
      expect(html.indexOf('2025')).toBeLessThan(html.indexOf('2024'));
      expect(html).toContain('année en cours');
      expect(html).toContain('pas de données');
      expect(html).toContain('4 256 kWh');
    });
  });
});
