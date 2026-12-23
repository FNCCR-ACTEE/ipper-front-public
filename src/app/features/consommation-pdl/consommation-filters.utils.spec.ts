import { describe, expect, it } from 'vitest';
import { CONSOMMATION_STATUS } from '@domains/consommations-pdl/consommations-pdl-types';
import {
  availableMonthOptions,
  availableSourceOptions,
  availableYearOptions,
  ConsommationFilterable,
  matchesConsommationFilters,
} from './consommation-filters.utils';
import {
  ConsommationFilters,
  EMPTY_CONSOMMATION_FILTERS,
} from './model/consommation-filters.model';

const { API, CONFLICT, MANUAL, MANUAL_CORRECTION, PENDING } = CONSOMMATION_STATUS;

const ROWS: ConsommationFilterable[] = [
  { annee: 2026, mois: 1, status: PENDING },
  { annee: 2026, mois: 2, status: CONFLICT },
  { annee: 2025, mois: 2, status: API },
  { annee: 2025, mois: 7, status: CONFLICT },
  { annee: 2024, mois: 7, status: MANUAL },
  { annee: 2024, mois: 8, status: API },
];

const filters = (overrides: Partial<ConsommationFilters>): ConsommationFilters => ({
  ...EMPTY_CONSOMMATION_FILTERS,
  ...overrides,
});

describe('matchesConsommationFilters', () => {
  it('should keep every row when no filter is active', () => {
    expect(
      ROWS.filter((row) => matchesConsommationFilters(row, EMPTY_CONSOMMATION_FILTERS)),
    ).toEqual(ROWS);
  });

  it('should combine the values of one column with OR', () => {
    const kept = ROWS.filter((row) =>
      matchesConsommationFilters(row, filters({ mois: [1, 2] })),
    );

    expect(kept).toEqual([ROWS[0], ROWS[1], ROWS[2]]);
  });

  it('should combine the columns with AND', () => {
    const kept = ROWS.filter((row) =>
      matchesConsommationFilters(row, filters({ annees: [2025], mois: [2, 7] })),
    );

    expect(kept).toEqual([ROWS[2], ROWS[3]]);
  });

  it('should combine the source with the other columns with AND', () => {
    const kept = ROWS.filter((row) =>
      matchesConsommationFilters(
        row,
        filters({ annees: [2025, 2026], statuts: [CONFLICT, PENDING] }),
      ),
    );

    expect(kept).toEqual([ROWS[0], ROWS[1], ROWS[3]]);
  });
});

describe('availableYearOptions', () => {
  it('should list every year, most recent first, when no other column is filtered', () => {
    expect(availableYearOptions(ROWS, EMPTY_CONSOMMATION_FILTERS)).toEqual([
      { value: 2026, label: '2026' },
      { value: 2025, label: '2025' },
      { value: 2024, label: '2024' },
    ]);
  });

  it('should only offer the years holding data for the selected months', () => {
    const options = availableYearOptions(ROWS, filters({ mois: [7, 8] }));

    expect(options.map((o) => o.value)).toEqual([2025, 2024]);
  });

  it('should only offer the years holding data for the selected sources', () => {
    const options = availableYearOptions(ROWS, filters({ statuts: [CONFLICT] }));

    expect(options.map((o) => o.value)).toEqual([2026, 2025]);
  });

  it('should keep a selected year even when the other filters leave it without data', () => {
    const options = availableYearOptions(ROWS, filters({ annees: [2026], mois: [7] }));

    expect(options.map((o) => o.value)).toEqual([2026, 2025, 2024]);
  });
});

describe('availableMonthOptions', () => {
  it('should list the months in calendar order with their label', () => {
    expect(availableMonthOptions(ROWS, EMPTY_CONSOMMATION_FILTERS)).toEqual([
      { value: 1, label: 'Janvier' },
      { value: 2, label: 'Février' },
      { value: 7, label: 'Juillet' },
      { value: 8, label: 'Août' },
    ]);
  });

  it('should only offer the months holding data for the selected years', () => {
    const options = availableMonthOptions(ROWS, filters({ annees: [2025] }));

    expect(options.map((o) => o.value)).toEqual([2, 7]);
  });

  it('should only offer the months holding data for the selected sources', () => {
    const options = availableMonthOptions(ROWS, filters({ statuts: [CONFLICT] }));

    expect(options.map((o) => o.value)).toEqual([2, 7]);
  });

  it('should keep a selected month even when the other filters leave it without data', () => {
    const options = availableMonthOptions(ROWS, filters({ annees: [2026], mois: [8] }));

    expect(options.map((o) => o.value)).toEqual([1, 2, 8]);
  });
});

describe('availableSourceOptions', () => {
  it('should list the sources present in the ticket order, labelled with the distributor', () => {
    expect(availableSourceOptions(ROWS, EMPTY_CONSOMMATION_FILTERS, 'Enedis')).toEqual([
      { value: CONFLICT, label: 'Conflit' },
      { value: API, label: 'Enedis' },
      { value: MANUAL, label: 'Saisie manuelle' },
      { value: PENDING, label: 'En attente Enedis' },
    ]);
  });

  it('should only offer the sources holding data for the selected years and months', () => {
    const options = availableSourceOptions(
      ROWS,
      filters({ annees: [2024, 2025], mois: [7] }),
      'Enedis',
    );

    expect(options.map((o) => o.value)).toEqual([CONFLICT, MANUAL]);
  });

  it('should keep a selected source even when the other filters leave it without data', () => {
    const options = availableSourceOptions(
      ROWS,
      filters({ annees: [2024], statuts: [MANUAL_CORRECTION] }),
      'Enedis',
    );

    expect(options).toEqual([
      { value: API, label: 'Enedis' },
      { value: MANUAL, label: 'Saisie manuelle' },
      { value: MANUAL_CORRECTION, label: 'Correction manuelle' },
    ]);
  });
});
