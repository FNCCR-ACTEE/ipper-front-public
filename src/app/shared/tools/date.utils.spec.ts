import {
  MAX_YEAR_RANGE_LENGTH,
  formatDate,
  parseDate,
  validateDateInput,
} from '@shared/tools/date.utils';

describe('formatDate', () => {
  describe("type 'date'", () => {
    it('should format a date as dd/mm/yyyy', () => {
      expect(formatDate(new Date(2025, 4, 26), 'date')).toBe('26/05/2025');
    });

    it('should pad single-digit day and month with a leading zero', () => {
      expect(formatDate(new Date(2025, 0, 5), 'date')).toBe('05/01/2025');
    });

    it('should format December 31 correctly', () => {
      expect(formatDate(new Date(2025, 11, 31), 'date')).toBe('31/12/2025');
    });
  });

  describe("type 'month'", () => {
    it('should format a date as mm/yyyy', () => {
      expect(formatDate(new Date(2025, 4, 1), 'month')).toBe('05/2025');
    });

    it('should pad single-digit month with a leading zero', () => {
      expect(formatDate(new Date(2025, 0, 1), 'month')).toBe('01/2025');
    });

    it('should format December correctly', () => {
      expect(formatDate(new Date(2025, 11, 1), 'month')).toBe('12/2025');
    });
  });

  describe("type 'year'", () => {
    it('should return the year as a 4-digit string', () => {
      expect(formatDate(new Date(2025, 0, 1), 'year')).toBe('2025');
    });
  });
});

describe('validateDateInput', () => {
  const currentYear = new Date().getFullYear();

  describe("type 'date'", () => {
    it("should return 'invalidFormat' for a non-date string", () => {
      expect(validateDateInput('abc', 'date')).toBe('invalidFormat');
    });

    it("should return 'invalidFormat' for a partial date", () => {
      expect(validateDateInput('26/05', 'date')).toBe('invalidFormat');
    });

    it("should return 'invalidFormat' for a month/year string", () => {
      expect(validateDateInput('05/2025', 'date')).toBe('invalidFormat');
    });

    it("should return 'invalidFormat' for a 2-digit year", () => {
      expect(validateDateInput('26/08/25', 'date')).toBe('invalidFormat');
    });

    it("should return 'invalidDate' for a non-existent date (April 31)", () => {
      expect(validateDateInput('31/04/2025', 'date')).toBe('invalidDate');
    });

    it("should return 'invalidDate' for February 29 on a non-leap year", () => {
      expect(validateDateInput('29/02/2025', 'date')).toBe('invalidDate');
    });

    it("should return 'invalidDate' for a year above the allowed range", () => {
      const year = currentYear + MAX_YEAR_RANGE_LENGTH + 1;
      expect(validateDateInput(`01/01/${year}`, 'date')).toBe('invalidDate');
    });

    it("should return 'invalidDate' for a year below the allowed range", () => {
      const year = currentYear - MAX_YEAR_RANGE_LENGTH - 1;
      expect(validateDateInput(`01/01/${year}`, 'date')).toBe('invalidDate');
    });

    it('should return null for a valid date', () => {
      expect(validateDateInput('26/05/2025', 'date')).toBeNull();
    });
  });

  describe("type 'month'", () => {
    it("should return 'invalidFormat' for a non-month string", () => {
      expect(validateDateInput('abc', 'month')).toBe('invalidFormat');
    });

    it("should return 'invalidDate' for month 13 (invalid month value)", () => {
      expect(validateDateInput('13/2025', 'month')).toBe('invalidDate');
    });

    it("should return 'invalidFormat' for a full date string", () => {
      expect(validateDateInput('26/05/2025', 'month')).toBe('invalidFormat');
    });

    it("should return 'invalidFormat' for a 2-digit year", () => {
      expect(validateDateInput('05/25', 'month')).toBe('invalidFormat');
    });

    it("should return 'invalidDate' for a year above the allowed range", () => {
      const year = currentYear + MAX_YEAR_RANGE_LENGTH + 1;
      expect(validateDateInput(`01/${year}`, 'month')).toBe('invalidDate');
    });

    it("should return 'invalidDate' for a year below the allowed range", () => {
      const year = currentYear - MAX_YEAR_RANGE_LENGTH - 1;
      expect(validateDateInput(`01/${year}`, 'month')).toBe('invalidDate');
    });

    it('should return null for a valid month', () => {
      expect(validateDateInput('05/2025', 'month')).toBeNull();
    });
  });

  describe("type 'year'", () => {
    it("should return 'invalidFormat' for a non-numeric string", () => {
      expect(validateDateInput('abcd', 'year')).toBe('invalidFormat');
    });

    it("should return 'invalidFormat' for a 2-digit year", () => {
      expect(validateDateInput('25', 'year')).toBe('invalidFormat');
    });

    it("should return 'invalidFormat' for a 3-digit year", () => {
      expect(validateDateInput('202', 'year')).toBe('invalidFormat');
    });

    it("should return 'invalidDate' for a year above the allowed range", () => {
      expect(
        validateDateInput(String(currentYear + MAX_YEAR_RANGE_LENGTH + 1), 'year'),
      ).toBe('invalidDate');
    });

    it("should return 'invalidDate' for a year below the allowed range", () => {
      expect(
        validateDateInput(String(currentYear - MAX_YEAR_RANGE_LENGTH - 1), 'year'),
      ).toBe('invalidDate');
    });

    it('should return null for a valid year', () => {
      expect(validateDateInput('2025', 'year')).toBeNull();
    });
  });
});

describe('parseDate', () => {
  const currentYear = new Date().getFullYear();

  describe('empty input', () => {
    it('should return null for an empty string regardless of type', () => {
      expect(parseDate('', 'date')).toBeNull();
      expect(parseDate('', 'month')).toBeNull();
      expect(parseDate('', 'year')).toBeNull();
    });
  });

  describe('invalid input', () => {
    it('should return null for an invalid format', () => {
      expect(parseDate('abc', 'date')).toBeNull();
    });

    it('should return null for an invalid date', () => {
      expect(parseDate('31/04/2025', 'date')).toBeNull();
    });
  });

  describe("type 'date'", () => {
    it('should parse a valid date and return the correct Date object', () => {
      const result = parseDate('26/05/2025', 'date');

      expect(result instanceof Date).toBe(true);
      expect(result!.getFullYear()).toBe(2025);
      expect(result!.getMonth()).toBe(4);
      expect(result!.getDate()).toBe(26);
    });

    it('should correctly resolve January (month 01) as month index 0', () => {
      expect(parseDate('15/01/2025', 'date')!.getMonth()).toBe(0);
    });

    it('should correctly resolve December (month 12) as month index 11', () => {
      expect(parseDate('31/12/2025', 'date')!.getMonth()).toBe(11);
    });

    it('should accept February 29 on a leap year', () => {
      const result = parseDate('29/02/2024', 'date');

      expect(result instanceof Date).toBe(true);
      expect(result!.getMonth()).toBe(1);
      expect(result!.getDate()).toBe(29);
    });

    it('should accept a date exactly at the upper year boundary', () => {
      const year = currentYear + MAX_YEAR_RANGE_LENGTH;
      expect(parseDate(`01/01/${year}`, 'date') instanceof Date).toBe(true);
    });

    it('should accept a date exactly at the lower year boundary', () => {
      const year = currentYear - MAX_YEAR_RANGE_LENGTH;
      expect(parseDate(`01/01/${year}`, 'date') instanceof Date).toBe(true);
    });
  });

  describe("type 'month'", () => {
    it('should parse a valid month string and return the first day of that month', () => {
      const result = parseDate('05/2025', 'month');

      expect(result instanceof Date).toBe(true);
      expect(result!.getFullYear()).toBe(2025);
      expect(result!.getMonth()).toBe(4);
      expect(result!.getDate()).toBe(1);
    });

    it('should correctly resolve January (01) as month index 0', () => {
      expect(parseDate('01/2025', 'month')!.getMonth()).toBe(0);
    });

    it('should correctly resolve December (12) as month index 11', () => {
      expect(parseDate('12/2025', 'month')!.getMonth()).toBe(11);
    });
  });

  describe("type 'year'", () => {
    it('should parse a valid year and return January 1st of that year', () => {
      const result = parseDate('2025', 'year');

      expect(result instanceof Date).toBe(true);
      expect(result!.getFullYear()).toBe(2025);
      expect(result!.getMonth()).toBe(0);
      expect(result!.getDate()).toBe(1);
    });

    it('should accept a year exactly at the upper boundary', () => {
      expect(
        parseDate(String(currentYear + MAX_YEAR_RANGE_LENGTH), 'year') instanceof Date,
      ).toBe(true);
    });

    it('should accept a year exactly at the lower boundary', () => {
      expect(
        parseDate(String(currentYear - MAX_YEAR_RANGE_LENGTH), 'year') instanceof Date,
      ).toBe(true);
    });
  });
});
