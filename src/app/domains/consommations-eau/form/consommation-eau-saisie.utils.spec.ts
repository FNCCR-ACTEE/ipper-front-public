import {
  addRow,
  buildSaisieModel,
  buildSaisiePayload,
  buildYearOptions,
  canAddRow,
  canRemoveRow,
  defaultYear,
  hasFilledVolume,
  removeRow,
  savedYears,
  selectableYears,
} from './consommation-eau-saisie.utils';

const CURRENT_YEAR = 2026;

describe('consommation-eau-saisie utils', () => {
  describe('selectableYears', () => {
    it('lists every year from the current one down to 2020', () => {
      expect(selectableYears(CURRENT_YEAR)).toEqual([
        2026, 2025, 2024, 2023, 2022, 2021, 2020,
      ]);
    });
  });

  describe('buildSaisieModel', () => {
    it('proposes the 5 last years, without a value, on a first entry', () => {
      expect(buildSaisieModel([], CURRENT_YEAR)).toEqual({
        firstEntry: true,
        rows: [2026, 2025, 2024, 2023, 2022].map((annee) => ({ annee, volume: '' })),
      });
    });

    it('proposes one row on the last year not entered yet when a history exists', () => {
      expect(buildSaisieModel([2026, 2024], CURRENT_YEAR)).toEqual({
        firstEntry: false,
        rows: [{ annee: 2025, volume: '' }],
      });
    });

    it('leaves the year to choose when every year is entered', () => {
      expect(
        buildSaisieModel(selectableYears(CURRENT_YEAR), CURRENT_YEAR).rows[0].annee,
      ).toBeNull();
    });
  });

  describe('defaultYear', () => {
    it('skips the entered years and those chosen on other rows', () => {
      expect(defaultYear(CURRENT_YEAR, [2026], [2025, null])).toBe(2024);
    });
  });

  describe('addRow', () => {
    it('adds the next older year on a first entry', () => {
      const model = addRow(buildSaisieModel([], CURRENT_YEAR), [], CURRENT_YEAR);

      expect(model.rows.at(-1)).toEqual({ annee: 2021, volume: '' });
    });

    it('stops at 2020 on a first entry', () => {
      let model = buildSaisieModel([], CURRENT_YEAR);
      model = addRow(model, [], CURRENT_YEAR);
      model = addRow(model, [], CURRENT_YEAR);

      expect(model.rows.at(-1)?.annee).toBe(2020);
      expect(canAddRow(model, [], CURRENT_YEAR)).toBe(false);
      expect(addRow(model, [], CURRENT_YEAR)).toBe(model);
    });

    it('adds a row on the last year neither entered nor chosen with a history', () => {
      const model = addRow(buildSaisieModel([2026], CURRENT_YEAR), [2026], CURRENT_YEAR);

      expect(model.rows).toEqual([
        { annee: 2025, volume: '' },
        { annee: 2024, volume: '' },
      ]);
    });

    it('stops when every remaining year has a row', () => {
      const entered = [2026, 2025, 2024, 2023, 2022];
      let model = buildSaisieModel(entered, CURRENT_YEAR);
      model = addRow(model, entered, CURRENT_YEAR);

      expect(model.rows.map((row) => row.annee)).toEqual([2021, 2020]);
      expect(canAddRow(model, entered, CURRENT_YEAR)).toBe(false);
    });
  });

  describe('removeRow', () => {
    it('removes a row when a history exists and several rows remain', () => {
      const model = addRow(buildSaisieModel([2026], CURRENT_YEAR), [2026], CURRENT_YEAR);

      expect(canRemoveRow(model)).toBe(true);
      expect(removeRow(model, 0).rows).toEqual([{ annee: 2024, volume: '' }]);
    });

    it('keeps the last row and the first entry rows', () => {
      const history = buildSaisieModel([2026], CURRENT_YEAR);
      const firstEntry = buildSaisieModel([], CURRENT_YEAR);

      expect(removeRow(history, 0)).toBe(history);
      expect(removeRow(firstEntry, 0)).toBe(firstEntry);
    });
  });

  describe('buildYearOptions', () => {
    it('greys the entered years and those chosen on another row', () => {
      const rows = [
        { annee: 2025, volume: '' },
        { annee: 2024, volume: '' },
      ];
      const options = buildYearOptions(CURRENT_YEAR, [2026], rows, 0);

      expect(options.find((o) => o.value === 2026)).toEqual({
        value: 2026,
        label: '2026',
        disabled: true,
        alreadyEntered: true,
      });
      expect(options.find((o) => o.value === 2025)?.disabled).toBe(false);
      expect(options.find((o) => o.value === 2024)).toMatchObject({
        disabled: true,
        alreadyEntered: false,
      });
      expect(options).toHaveLength(7);
    });
  });

  describe('payload', () => {
    const model = {
      firstEntry: true,
      rows: [
        { annee: 2026, volume: '1250.5' },
        { annee: 2025, volume: '' },
        { annee: 2024, volume: '0' },
      ],
    };

    it('sends every row, an empty one as a null volume ignored by the API', () => {
      expect(buildSaisiePayload('pdl-1', model)).toEqual({
        pdlId: 'pdl-1',
        annees: [
          { annee: 2026, volume: 1250.5 },
          { annee: 2025, volume: null },
          { annee: 2024, volume: 0 },
        ],
      });
    });

    it('lists the saved years, oldest first, zero included', () => {
      expect(savedYears(model)).toEqual([2024, 2026]);
    });

    it('accepts the number the native input gives', () => {
      const rows = [{ annee: 2026, volume: 12 as unknown as string }];

      expect(hasFilledVolume(rows)).toBe(true);
      expect(buildSaisiePayload('pdl-1', { firstEntry: true, rows }).annees).toEqual([
        { annee: 2026, volume: 12 },
      ]);
    });

    it('keeps the decimals typed with a comma', () => {
      const rows = [{ annee: 2026, volume: '12,5' }];

      expect(buildSaisiePayload('pdl-1', { firstEntry: true, rows }).annees).toEqual([
        { annee: 2026, volume: 12.5 },
      ]);
    });

    it('detects a form without any value', () => {
      expect(hasFilledVolume([{ annee: 2026, volume: '  ' }])).toBe(false);
    });
  });
});
