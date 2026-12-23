import { DISTRIBUTOR } from '@domains/consentements/consentements.models';
import { CONSOMMATION_STATUS } from './consommations-pdl-types';
import { consommationResponseMock } from './consommations-pdl.mock';
import {
  comparePeriodsDesc,
  CONSOMMATION_ROLLING_MONTHS,
  consommationFormPrefill,
  consommationPdlYearOptions,
  missingPeriods,
  MONTH_OPTIONS,
  previousCorrectionValue,
  distributorLabel,
  rollingPeriods,
} from './consommations-pdl.utils';

describe('consommations-pdl.utils', () => {
  describe('distributorLabel', () => {
    it('should name each distributor', () => {
      expect(distributorLabel(DISTRIBUTOR.ENEDIS)).toBe('Enedis');
      expect(distributorLabel(DISTRIBUTOR.GRDF)).toBe('GRDF');
    });
  });

  describe('previousCorrectionValue', () => {
    it('should offer the discarded manual value on a conflict resolved for the distributor', () => {
      const item = consommationResponseMock({
        consommation: 120,
        consommationApi: 150,
        statut: CONSOMMATION_STATUS.API,
      });

      expect(previousCorrectionValue(item)).toBe(120);
    });

    it('should offer nothing on a telemetered row without any manual entry', () => {
      const item = consommationResponseMock({
        consommation: null,
        consommationApi: 150,
        statut: CONSOMMATION_STATUS.API,
      });

      expect(previousCorrectionValue(item)).toBeNull();
    });

    it('should offer nothing on the other statuses', () => {
      const statuses = [
        CONSOMMATION_STATUS.MANUAL,
        CONSOMMATION_STATUS.MANUAL_CORRECTION,
        CONSOMMATION_STATUS.CONFLICT,
        CONSOMMATION_STATUS.PENDING,
      ];

      for (const status of statuses) {
        const item = consommationResponseMock({
          consommation: 120,
          consommationApi: 150,
          statut: status,
        });

        expect(previousCorrectionValue(item)).toBeNull();
      }
    });
  });

  describe('consommationFormPrefill', () => {
    it('should map a row onto the consumption form fields', () => {
      const item = consommationResponseMock({
        annee: 2024,
        mois: 3,
        consommation: 120,
        cout: 42,
      });

      expect(consommationFormPrefill(item)).toEqual({
        annee: 2024,
        mois: 3,
        consommation: 120,
        coutTTC: 42,
      });
    });
  });

  describe('consommationPdlYearOptions', () => {
    it('should list years from current down to 2021 in descending order', () => {
      const current = new Date().getFullYear();
      const options = consommationPdlYearOptions();

      expect(options[0].value).toBe(current);
      expect(options[options.length - 1].value).toBe(2021);
      expect(options.length).toBe(current - 2021 + 1);

      const values = options.map((o) => o.value as number);
      const sortedDesc = [...values].sort((a, b) => b - a);
      expect(values).toEqual(sortedDesc);
    });
  });

  describe('MONTH_OPTIONS', () => {
    it('should expose 12 months with capitalized labels and 1-12 values', () => {
      expect(MONTH_OPTIONS.length).toBe(12);
      expect(MONTH_OPTIONS[0]).toEqual({ label: 'Janvier', value: 1 });
      expect(MONTH_OPTIONS[11]).toEqual({ label: 'Décembre', value: 12 });
    });
  });

  describe('rollingPeriods', () => {
    it('should end on the last completed month, never on the current one', () => {
      const periods = rollingPeriods(3, new Date(2026, 4, 15));

      expect(periods).toEqual([
        { annee: 2026, mois: 4 },
        { annee: 2026, mois: 3 },
        { annee: 2026, mois: 2 },
      ]);
    });

    it('should walk back across the new year', () => {
      const periods = rollingPeriods(3, new Date(2026, 0, 20));

      expect(periods).toEqual([
        { annee: 2025, mois: 12 },
        { annee: 2025, mois: 11 },
        { annee: 2025, mois: 10 },
      ]);
    });

    it('should not overflow on the shorter months', () => {
      const periods = rollingPeriods(4, new Date(2026, 2, 31));

      expect(periods).toEqual([
        { annee: 2026, mois: 2 },
        { annee: 2026, mois: 1 },
        { annee: 2025, mois: 12 },
        { annee: 2025, mois: 11 },
      ]);
    });

    it('should span three years by default', () => {
      const periods = rollingPeriods(undefined, new Date(2026, 4, 15));

      expect(CONSOMMATION_ROLLING_MONTHS).toBe(36);
      expect(periods.length).toBe(36);
      expect(periods.at(-1)).toEqual({ annee: 2023, mois: 5 });
    });
  });

  describe('missingPeriods', () => {
    const referencePeriods = rollingPeriods(3, new Date(2026, 4, 15));

    it('should keep only the periods absent from the data, in range order', () => {
      expect(missingPeriods([{ annee: 2026, mois: 3 }], referencePeriods)).toEqual([
        { annee: 2026, mois: 4 },
        { annee: 2026, mois: 2 },
      ]);
    });

    it('should return the whole range when nothing has been received', () => {
      expect(missingPeriods([], referencePeriods)).toEqual(referencePeriods);
    });

    it('should ignore data outside of the range', () => {
      expect(missingPeriods([{ annee: 2019, mois: 7 }], referencePeriods)).toEqual(
        referencePeriods,
      );
    });
  });

  describe('comparePeriodsDesc', () => {
    it('should sort by year then by month, most recent first', () => {
      const periods = [
        { annee: 2025, mois: 12 },
        { annee: 2026, mois: 1 },
        { annee: 2025, mois: 2 },
      ];

      expect([...periods].sort(comparePeriodsDesc)).toEqual([
        { annee: 2026, mois: 1 },
        { annee: 2025, mois: 12 },
        { annee: 2025, mois: 2 },
      ]);
    });
  });
});
