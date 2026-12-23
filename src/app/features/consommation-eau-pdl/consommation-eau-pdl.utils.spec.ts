import { describe, expect, it } from 'vitest';
import { ConsommationEauAnnee } from '@domains/consommations-eau/consommations-eau.models';
import {
  deletedYearsMessage,
  deleteYearsModalMessage,
  deleteYearsModalTitle,
  entryDetailLabel,
  minutesBetween,
  parseWaterVolume,
  resolveWaterYearSave,
  toWaterAnnualChartData,
  toWaterChartEmptyYears,
  toWaterHistoryRows,
  WaterHistoryRow,
} from './consommation-eau-pdl.utils';

const year = (
  annee: number,
  volume: number | null,
  overrides: Partial<ConsommationEauAnnee> = {},
): ConsommationEauAnnee => ({
  annee,
  id: volume === null ? null : `id-${annee}`,
  volume,
  saisieUserName: volume === null ? null : 'A. Kostanov',
  saisieAt: volume === null ? null : '2027-01-15T10:00:00Z',
  ...overrides,
});

const row = (overrides: Partial<WaterHistoryRow> = {}): WaterHistoryRow => ({
  annee: 2025,
  id: 'id-2025',
  volume: 1940,
  volumeLabel: '1 940',
  detail: '',
  ...overrides,
});

describe('consommation-eau-pdl.utils', () => {
  describe('entryDetailLabel', () => {
    it('should name the author and the entry date', () => {
      expect(entryDetailLabel(year(2025, 1940))).toBe(
        'Saisi par A. Kostanov · 15/01/2027',
      );
    });

    it('should keep a zero volume as an entered value', () => {
      expect(entryDetailLabel(year(2023, 0))).toBe('Saisi par A. Kostanov · 15/01/2027');
    });
  });

  describe('toWaterHistoryRows', () => {
    it('should only list the entered years, most recent first', () => {
      const rows = toWaterHistoryRows([
        year(2023, 2840.5),
        year(2024, null),
        year(2025, 0),
      ]);

      expect(rows.map((entry) => entry.annee)).toEqual([2025, 2023]);
      expect(rows[0].volumeLabel).toBe('0');
      expect(rows[1].volumeLabel).toBe('2 840,5'.replace(' ', '\u202f'));
    });
  });

  describe('toWaterAnnualChartData', () => {
    it('should leave an empty year without a bar rather than at zero', () => {
      const data = toWaterAnnualChartData([year(2025, 1940), year(2024, null)]);

      expect(data.map((entry) => entry.category)).toEqual(['2024', '2025']);
      expect(data[0].barSerie).toBeNull();
      expect(data[1].barSerie).toBe(1940);
    });

    it('should list the empty years for the axis badge', () => {
      expect(toWaterChartEmptyYears([year(2025, 1940), year(2024, null)])).toEqual([
        '2024',
      ]);
    });
  });

  describe('parseWaterVolume', () => {
    it('should read a French formatted number', () => {
      expect(parseWaterVolume('2 590,5')).toBe(2590.5);
      expect(parseWaterVolume(' 1 940 ')).toBe(1940);
      expect(parseWaterVolume('0')).toBe(0);
    });

    it('should read an empty field as no value', () => {
      expect(parseWaterVolume('  ')).toBeNull();
    });

    it('should refuse a negative or a non numeric value', () => {
      expect(parseWaterVolume('-3')).toBeUndefined();
      expect(parseWaterVolume('abc')).toBeUndefined();
    });
  });

  describe('resolveWaterYearSave', () => {
    it('should correct an entered year whose value changed', () => {
      expect(resolveWaterYearSave(row(), '2 000')).toEqual({
        kind: 'correct',
        id: 'id-2025',
        volume: 2000,
      });
    });

    it('should do nothing for an unchanged or cleared value', () => {
      expect(resolveWaterYearSave(row(), '1940')).toEqual({ kind: 'none' });
      expect(resolveWaterYearSave(row(), '')).toEqual({ kind: 'none' });
    });

    it('should flag an invalid value', () => {
      expect(resolveWaterYearSave(row(), 'x')).toEqual({ kind: 'invalid' });
    });
  });

  describe('deletion labels', () => {
    it('should agree with the number of years', () => {
      expect(deleteYearsModalTitle(1)).toBe('Supprimer 1 année');
      expect(deleteYearsModalTitle(3)).toBe('Supprimer 3 années');
      expect(deletedYearsMessage(1)).toBe('L’année a bien été supprimée.');
      expect(deletedYearsMessage(2)).toBe('2 années ont bien été supprimées.');
      expect(deleteYearsModalMessage([2024, 2022])).toBe(
        'Les consommations de 2022, 2024 seront supprimées. Cette action est irréversible.',
      );
    });
  });

  describe('minutesBetween', () => {
    it('should count whole minutes and never go negative', () => {
      const from = new Date('2026-12-14T10:00:00Z');
      expect(minutesBetween(from, new Date('2026-12-14T10:02:59Z'))).toBe(2);
      expect(minutesBetween(from, new Date('2026-12-14T09:59:00Z'))).toBe(0);
    });
  });
});
