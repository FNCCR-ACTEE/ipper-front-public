import {
  LIVRAISON_ANNUAL_STATUS,
  LivraisonAnnualResponse,
  LivraisonResponse,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import { LivraisonUtils } from './livraison.utils';

const annualLivraison = (
  item: Partial<LivraisonAnnualResponse>,
): LivraisonAnnualResponse => ({
  annee: 2024,
  quantite: 0,
  statut: LIVRAISON_ANNUAL_STATUS.FILLED,
  nombreLivraisons: 0,
  ...item,
});

// La locale fr-FR utilise une espace fine insécable (U+202F) comme séparateur de
// milliers ; on la normalise en espace simple pour des assertions lisibles et
// robustes selon la version d'ICU.
// eslint-disable-next-line no-irregular-whitespace -- U+202F/U+00A0 volontaires
const normalizeSpaces = (value: string): string => value.replace(/[  ]/g, ' ');

describe('LivraisonUtils', () => {
  describe('formatVolume', () => {
    it('should format a number with the fr-FR thousands separator', () => {
      expect(normalizeSpaces(LivraisonUtils.formatVolume(1234567))).toEqual('1 234 567');
    });

    it('should keep up to two fraction digits', () => {
      expect(normalizeSpaces(LivraisonUtils.formatVolume(1234.567))).toEqual('1 234,57');
    });

    it('should format zero', () => {
      expect(LivraisonUtils.formatVolume(0)).toEqual('0');
    });
  });

  describe('detailLabel', () => {
    it('should mention the current year on the annee_en_cours statut', () => {
      expect(
        LivraisonUtils.detailLabel(
          annualLivraison({
            statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR,
            nombreLivraisons: 3,
          }),
        ),
      ).toBe('3 livraisons enregistrées (année en cours)');
    });

    it('should singularize the noun for a single current-year livraison', () => {
      expect(
        LivraisonUtils.detailLabel(
          annualLivraison({
            statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR,
            nombreLivraisons: 1,
          }),
        ),
      ).toBe('1 livraison enregistrée (année en cours)');
    });

    it('should return a fallback message when a past year has no livraison', () => {
      expect(
        LivraisonUtils.detailLabel(
          annualLivraison({
            annee: 2022,
            statut: LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON,
          }),
        ),
      ).toBe('Aucune livraison enregistrée pour 2022');
    });

    it('should pluralize the noun for several livraisons in a past year', () => {
      expect(LivraisonUtils.detailLabel(annualLivraison({ nombreLivraisons: 5 }))).toBe(
        '5 livraisons enregistrées',
      );
    });

    it('should singularize the noun for a single livraison in a past year', () => {
      expect(LivraisonUtils.detailLabel(annualLivraison({ nombreLivraisons: 1 }))).toBe(
        '1 livraison enregistrée',
      );
    });
  });

  describe('buildComparaisonTitle', () => {
    it('should interpolate energy type and unit', () => {
      expect(LivraisonUtils.buildComparaisonTitle('Fioul', 'L')).toBe(
        'Comparaison de la livraison annuelle de fioul (en L)',
      );
    });
  });

  describe('buildComparaisonMensuelleTitle', () => {
    it('should interpolate energy type and unit', () => {
      expect(LivraisonUtils.buildComparaisonMensuelleTitle('Fioul', 'L')).toBe(
        'Comparaison des quantités livrées de fioul par mois (en L)',
      );
    });
  });

  describe('getDefaultVisibleMensuelleYears', () => {
    it('should return the current year and the previous one', () => {
      expect(LivraisonUtils.getDefaultVisibleMensuelleYears(2026)).toEqual([2025, 2026]);
      expect(LivraisonUtils.getDefaultVisibleMensuelleYears(2021)).toEqual([2021]);
    });
  });

  describe('buildComparaisonMensuelleSeries', () => {
    it('should aggregate livraisons by year and month and keep empty slots as null', () => {
      const series = LivraisonUtils.buildComparaisonMensuelleSeries(
        [
          {
            id: '1',
            dateLivraison: '2024-02-10',
            quantiteLivree: 2400,
          } as never,
          {
            id: '2',
            dateLivraison: '2024-02-20',
            quantiteLivree: 100,
          } as never,
          {
            id: '3',
            dateLivraison: '2025-05-03',
            quantiteLivree: 800,
          } as never,
        ],
        { currentYear: 2025 },
      );

      const year2024 = series.find((entry) => entry.year === 2024);
      const year2025 = series.find((entry) => entry.year === 2025);
      expect(year2024?.values[1]).toBe(2500);
      expect(year2024?.values[0]).toBeNull();
      expect(year2025?.values[4]).toBe(800);
    });
  });

  describe('toComparaisonMensuelleGroupedBarSeries', () => {
    it('should keep one series per visible year so empty months still occupy a slot', () => {
      const series = LivraisonUtils.buildComparaisonMensuelleSeries(
        [{ id: '1', dateLivraison: '2024-09-01', quantiteLivree: 12 } as never],
        { currentYear: 2025 },
      );
      const bars = LivraisonUtils.toComparaisonMensuelleGroupedBarSeries(
        series,
        [2024, 2025],
      );

      expect(bars.map((bar) => bar.name)).toEqual(['2024', '2025']);
      expect(bars[0].values[8]).toBe(12);
      expect(bars[1].values[8]).toBeNull();
    });
  });

  describe('toAnnualChartData', () => {
    it('should sort years ascending and map quantite to the bar serie', () => {
      const bars = LivraisonUtils.toAnnualChartData([
        annualLivraison({ annee: 2024, quantite: 12 }),
        annualLivraison({ annee: 2023, quantite: 15 }),
      ]);

      expect(bars.map((bar) => bar.category)).toEqual(['2023', '2024']);
      expect(bars.map((bar) => bar.barSerie)).toEqual([15, 12]);
    });

    it('should color each bar with its year style', () => {
      const [bar] = LivraisonUtils.toAnnualChartData([annualLivraison({ annee: 2023 })]);

      expect(bar.barItemColor).toBe('other-blossom');
    });
  });

  describe('toAnnualChartCategoryEmpties', () => {
    it('should flag the years the API marks aucune_livraison', () => {
      const empties = LivraisonUtils.toAnnualChartCategoryEmpties([
        annualLivraison({ annee: 2022, statut: LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON }),
        annualLivraison({ annee: 2023, quantite: 8, nombreLivraisons: 1 }),
        annualLivraison({ annee: 2024, statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR }),
      ]);

      expect(empties).toEqual(['2022']);
    });
  });

  describe('formatAnnualChartTooltip', () => {
    const items: LivraisonAnnualResponse[] = [
      annualLivraison({ annee: 2023, quantite: 12, nombreLivraisons: 1 }),
      annualLivraison({ annee: 2022, statut: LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON }),
      annualLivraison({ annee: 2024, statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR }),
    ];

    it('should return an empty string when the hovered bar is missing', () => {
      expect(LivraisonUtils.formatAnnualChartTooltip([], items, 'L')).toBe('');
    });

    it('should return an empty string for a year absent from the API payload', () => {
      expect(
        LivraisonUtils.formatAnnualChartTooltip(
          [{ seriesIndex: 0, name: '2019', value: 0 }],
          items,
          'L',
        ),
      ).toBe('');
    });

    it('should show the other unit in parentheses when a conversion is available', () => {
      const html = LivraisonUtils.formatAnnualChartTooltip(
        [{ seriesIndex: 0, name: '2023', value: 12 }],
        items,
        'L',
        () => '120 kWh',
      );
      expect(html).toContain('2023 :');
      expect(html).toContain('L (120 kWh)');
    });

    it('should show year and volume for a year with livraisons', () => {
      const html = LivraisonUtils.formatAnnualChartTooltip(
        [{ seriesIndex: 0, name: '2023', value: 12 }],
        items,
        'L',
      );
      expect(html).toContain('2023 :');
      expect(html).toContain('L');
      expect(html).not.toContain('Aucune livraison');
    });

    it('should show the empty-year badge instead of the missing-data consommation copy', () => {
      const html = LivraisonUtils.formatAnnualChartTooltip(
        [{ seriesIndex: 0, name: '2022', value: 0 }],
        items,
        'L',
      );
      expect(html).toContain('>2022<');
      expect(html).not.toContain('2022 :');
      expect(html).toContain('Aucune livraison');
      expect(html).toContain("Voir l'historique des livraisons annuelles.");
      expect(html).not.toContain('Données manquantes');
    });

    it('should keep the volume tooltip for the current year even without livraison', () => {
      const html = LivraisonUtils.formatAnnualChartTooltip(
        [{ seriesIndex: 0, name: '2024', value: 0 }],
        items,
        'L',
      );
      expect(html).toContain('2024 :');
      expect(html).not.toContain('Aucune livraison');
    });
  });

  describe('energieFinale', () => {
    it('should keep the entered volume when the PDL is already in kWh', () => {
      expect(LivraisonUtils.energieFinale(1200, 'kwh', null)).toBe(1200);
      expect(LivraisonUtils.energieFinale(1200, 'kWh', 9.97)).toBe(1200);
    });

    it('should convert with the referential coefficient', () => {
      expect(LivraisonUtils.energieFinale(2450, 'litre', 9.97)).toBeCloseTo(24426.5);
    });

    it('should return null when the coefficient is missing', () => {
      expect(LivraisonUtils.energieFinale(2450, 'm3', null)).toBeNull();
      expect(LivraisonUtils.energieFinale(2450, 'm3', undefined)).toBeNull();
    });
  });

  describe('buildHistoryRows', () => {
    const delivery = (
      overrides: Omit<Partial<LivraisonResponse>, 'dateLivraison'> & {
        id: string;
        /** Chaîne `YYYY-MM-DD`, comme la renvoie l'API. */
        dateLivraison: string;
      },
    ): LivraisonResponse =>
      ({
        pdlId: 'pdl-1',
        quantiteLivree: 100,
        unit: 'litre',
        cout: null,
        stockAvantLivraison: null,
        createdAt: new Date(2026, 6, 9),
        updatedAt: new Date(2026, 6, 9),
        ...overrides,
      }) as unknown as LivraisonResponse;

    const options = {
      unit: 'litre',
      coefficient: 10,
      collapsedYears: new Set<number>(),
    };

    it('should nest each delivery under its year and keep the annual total', () => {
      const rows = LivraisonUtils.buildHistoryRows(
        [
          annualLivraison({
            annee: 2024,
            quantite: 2450,
            nombreLivraisons: 1,
            statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR,
          }),
          annualLivraison({ annee: 2023, quantite: 9220, nombreLivraisons: 2 }),
        ],
        [
          delivery({
            id: 'late',
            dateLivraison: '2023-09-07',
            quantiteLivree: 8020,
          }),
          delivery({
            id: 'early',
            dateLivraison: '2023-04-02',
            quantiteLivree: 1200,
          }),
          delivery({
            id: 'now',
            dateLivraison: '2024-08-03',
            quantiteLivree: 2450,
          }),
        ],
        options,
      );

      expect(rows.map((row) => row.id)).toEqual([
        'year-2024',
        'now',
        'year-2023',
        'late',
        'early',
      ]);
      expect(rows[0]).toMatchObject({
        isExpanded: true,
        canExpand: true,
        isGroup: true,
        data: { kind: 'year', quantite: 2450, energieFinale: 24500 },
      });
      expect(rows[1].data).toMatchObject({
        kind: 'delivery',
        quantite: 2450,
        energieFinale: 24500,
        dateLabel: '03/08/2024',
        detail: 'Saisi le 09/07/2026',
      });
    });

    it('should keep a 1 January delivery in the year written by the API', () => {
      const rows = LivraisonUtils.buildHistoryRows(
        [annualLivraison({ annee: 2024, quantite: 10, nombreLivraisons: 1 })],
        [delivery({ id: 'new-year', dateLivraison: '2024-01-01', quantiteLivree: 10 })],
        options,
      );

      expect(rows.map((row) => row.id)).toEqual(['year-2024', 'new-year']);
      expect(rows[1].data).toMatchObject({ dateLabel: '01/01/2024' });
    });

    it('should hide deliveries of a collapsed year', () => {
      const rows = LivraisonUtils.buildHistoryRows(
        [annualLivraison({ annee: 2024, quantite: 10, nombreLivraisons: 1 })],
        [delivery({ id: 'now', dateLivraison: '2024-01-02' })],
        { ...options, collapsedYears: new Set([2024]) },
      );

      expect(rows.map((row) => row.id)).toEqual(['year-2024']);
      expect(rows[0].isExpanded).toBe(false);
    });

    it('should keep an empty year without a chevron or a kWh total', () => {
      const rows = LivraisonUtils.buildHistoryRows(
        [
          annualLivraison({
            annee: 2022,
            quantite: 0,
            nombreLivraisons: 0,
            statut: LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON,
          }),
        ],
        [],
        options,
      );

      expect(rows).toEqual([
        expect.objectContaining({
          id: 'year-2022',
          canExpand: false,
          isGroup: false,
          isExpanded: false,
          data: expect.objectContaining({
            quantite: null,
            energieFinale: null,
            detail: 'Aucune livraison enregistrée pour 2022',
          }),
        }),
      ]);
    });

    it('should keep the entered volume when the PDL is already in kWh', () => {
      const rows = LivraisonUtils.buildHistoryRows(
        [annualLivraison({ annee: 2024, quantite: 80, nombreLivraisons: 1 })],
        [
          delivery({
            id: 'now',
            dateLivraison: '2024-01-02',
            quantiteLivree: 80,
          }),
        ],
        { unit: 'kwh', coefficient: null, collapsedYears: new Set() },
      );

      expect(rows[0].data).toMatchObject({ energieFinale: 80 });
      expect(rows[1].data).toMatchObject({ energieFinale: 80 });
    });
  });
});
