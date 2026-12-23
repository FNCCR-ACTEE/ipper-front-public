import { MultiPolygon, Polygon } from 'geojson';
import { Tools, parseInteger, parseDecimal, formatDateWithoutTime } from './tools';

describe('Tools', () => {
  describe('isDefined', () => {
    it('should return true for defined values', () => {
      expect(Tools.isDefined('test')).toBe(true);
      expect(Tools.isDefined('')).toBe(true);
      expect(Tools.isDefined(['test', 1])).toBe(true);
      expect(Tools.isDefined([])).toBe(true);
      expect(Tools.isDefined({ nom: 'Maxime' })).toBe(true);
      expect(Tools.isDefined({})).toBe(true);
      expect(Tools.isDefined(3454)).toBe(true);
      expect(Tools.isDefined(true)).toBe(true);
      expect(Tools.isDefined(false)).toBe(true);
      expect(Tools.isDefined(0)).toBe(true);
      expect(Tools.isDefined(NaN)).toBe(true);
    });

    it('should return false for undefined and null', () => {
      expect(Tools.isDefined(undefined)).toBe(false);
      expect(Tools.isDefined(null)).toBe(false);
      expect(Tools.isDefined()).toBe(false);
    });
  });

  describe('getSirenFromSiret', () => {
    it('should return the first 9 digits of a valid SIRET', () => {
      expect(Tools.getSirenFromSiret('12345678901234')).toBe('123456789');
    });

    it('should remove spaces and return first 9 characters', () => {
      expect(Tools.getSirenFromSiret('123 456 789 01234')).toBe('123456789');
      expect(Tools.getSirenFromSiret('123 45 678 901234')).toBe('123456789');
    });

    it('should return empty string if SIRET is empty', () => {
      expect(Tools.getSirenFromSiret('')).toBe('');
    });

    it('should return the whole string if SIRET is less than 9 characters', () => {
      expect(Tools.getSirenFromSiret('12345')).toBe('12345');
      expect(Tools.getSirenFromSiret('1234')).toBe('1234');
    });

    it('should handle SIRET with non-numeric characters', () => {
      expect(Tools.getSirenFromSiret('ABCDEF123456789')).toBe('ABCDEF123');
    });
  });

  describe('formatSiren', () => {
    it('should format a 9-digit SIREN with spaces', () => {
      expect(Tools.formatSiren('123456789')).toBe('123 456 789');
    });

    it('should return already formatted SIREN unchanged', () => {
      expect(Tools.formatSiren('123 456 789')).toBe('123 456 789');
    });

    it('should handle empty string', () => {
      expect(Tools.formatSiren('')).toBe('');
    });

    it('should handle SIREN shorter than 9 digits', () => {
      expect(Tools.formatSiren('12345')).toBe('123 45');
      expect(Tools.formatSiren('123')).toBe('123');
    });

    it('should extract and format SIREN from a 14-digit SIRET', () => {
      expect(Tools.formatSiren('12345678901234')).toBe('123 456 789');
    });

    it('should extract and format SIREN from a SIRET with spaces', () => {
      expect(Tools.formatSiren('123 456 789 01234')).toBe('123 456 789');
    });
  });

  describe('formatSiret', () => {
    it('should group the SIREN by 3 and keep the NIC as a single block', () => {
      expect(Tools.formatSiret('47976684200724')).toBe('479 766 842 00724');
    });

    it('should normalize an already spaced SIRET', () => {
      expect(Tools.formatSiret('479 766 842 007 24')).toBe('479 766 842 00724');
    });

    it('should format a bare SIREN without trailing space', () => {
      expect(Tools.formatSiret('479766842')).toBe('479 766 842');
    });

    it('should handle empty string', () => {
      expect(Tools.formatSiret('')).toBe('');
    });
  });

  describe('valueIsFilled', () => {
    it('should return true for non-empty strings', () => {
      expect(Tools.valueIsFilled('test')).toBe(true);
      expect(Tools.valueIsFilled('0')).toBe(true);
      expect(Tools.valueIsFilled(' ')).toBe(true);
    });

    it('should return true for numbers', () => {
      expect(Tools.valueIsFilled(0)).toBe(true);
      expect(Tools.valueIsFilled(1)).toBe(true);
      expect(Tools.valueIsFilled(-1)).toBe(true);
      expect(Tools.valueIsFilled(3.14)).toBe(true);
      expect(Tools.valueIsFilled(NaN)).toBe(true);
    });

    it('should return true for booleans', () => {
      expect(Tools.valueIsFilled(true)).toBe(true);
      expect(Tools.valueIsFilled(false)).toBe(true);
    });

    it('should return true for objects and arrays', () => {
      expect(Tools.valueIsFilled({})).toBe(true);
      expect(Tools.valueIsFilled({ key: 'value' })).toBe(true);
      expect(Tools.valueIsFilled([])).toBe(true);
      expect(Tools.valueIsFilled([1, 2, 3])).toBe(true);
    });

    it('should return false for null', () => {
      expect(Tools.valueIsFilled(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(Tools.valueIsFilled(undefined)).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(Tools.valueIsFilled('')).toBe(false);
    });
  });

  describe('getInitials', () => {
    it('should return initials of two words', () => {
      expect(Tools.getInitials('Jean Dupont')).toBe('JD');
    });

    it('should return single initial for one word', () => {
      expect(Tools.getInitials('Jean')).toBe('J');
    });

    it('should return only two initials for three or more words', () => {
      expect(Tools.getInitials('Jean Pierre Dupont')).toBe('JP');
    });

    it('should return uppercase initials regardless of input case', () => {
      expect(Tools.getInitials('jean dupont')).toBe('JD');
      expect(Tools.getInitials('jean DUPONT')).toBe('JD');
    });

    it('should return empty string for empty input', () => {
      expect(Tools.getInitials('')).toBe('');
    });

    it('should return empty string for whitespace-only input', () => {
      expect(Tools.getInitials('   ')).toBe('');
    });

    it('should handle extra whitespace between words', () => {
      expect(Tools.getInitials('  Jean   Dupont  ')).toBe('JD');
    });

    it('should handle single character words', () => {
      expect(Tools.getInitials('A B')).toBe('AB');
    });
  });

  describe('convertToMultiPolygon', () => {
    it('should convert Polygon to MultiPolygon', () => {
      const polygon: Polygon = {
        type: 'Polygon',
        coordinates: [
          [
            [2.35, 48.85],
            [2.36, 48.85],
            [2.36, 48.86],
            [2.35, 48.86],
            [2.35, 48.85],
          ],
        ],
      };

      const result = Tools.convertToMultiPolygon(polygon);

      expect(result.type).toBe('MultiPolygon');
      expect(result.coordinates).toEqual([polygon.coordinates]);
    });

    it('should return MultiPolygon unchanged', () => {
      const multiPoly: MultiPolygon = {
        type: 'MultiPolygon',
        coordinates: [
          [
            [
              [2.35, 48.85],
              [2.36, 48.85],
              [2.36, 48.86],
              [2.35, 48.86],
              [2.35, 48.85],
            ],
          ],
        ],
      };

      const result = Tools.convertToMultiPolygon(multiPoly);

      expect(result).toEqual(multiPoly);
      expect(result.type).toBe('MultiPolygon');
    });

    it('should handle Polygon with holes', () => {
      const polygon: Polygon = {
        type: 'Polygon',
        coordinates: [
          [
            [2.35, 48.85],
            [2.37, 48.85],
            [2.37, 48.87],
            [2.35, 48.87],
            [2.35, 48.85],
          ],
          [
            [2.355, 48.855],
            [2.365, 48.855],
            [2.365, 48.865],
            [2.355, 48.865],
            [2.355, 48.855],
          ],
        ],
      };

      const result = Tools.convertToMultiPolygon(polygon);

      expect(result.type).toBe('MultiPolygon');
      expect(result.coordinates[0]).toEqual(polygon.coordinates);
    });
  });

  describe('sortByName', () => {
    it('should sort items alphabetically by nom (case insensitive)', () => {
      const items = [
        { nom: 'Charlie', id: '1' },
        { nom: 'alice', id: '2' },
        { nom: 'Bob', id: '3' },
      ];

      const result = Tools.sortByName(items);

      expect(result.map((i) => i.nom)).toEqual(['alice', 'Bob', 'Charlie']);
    });

    it('should sort by id when nom is identical', () => {
      const items = [
        { nom: 'Alice', id: '3' },
        { nom: 'Alice', id: '1' },
        { nom: 'Alice', id: '2' },
      ];

      const result = Tools.sortByName(items);

      expect(result.map((i) => i.id)).toEqual(['1', '2', '3']);
    });

    it('should place items with empty nom at the end', () => {
      const items = [
        { nom: '', id: '1' },
        { nom: 'Alice', id: '2' },
        { nom: 'Bob', id: '3' },
      ];

      const result = Tools.sortByName(items);

      expect(result.map((i) => i.id)).toEqual(['2', '3', '1']);
    });

    it('should place items with null nom at the end', () => {
      const items = [
        { nom: null as unknown as string, id: '1' },
        { nom: 'Alice', id: '2' },
      ];

      const result = Tools.sortByName(items);

      expect(result.map((i) => i.id)).toEqual(['2', '1']);
    });

    it('should place items with undefined nom at the end', () => {
      const items = [
        { nom: undefined as unknown as string, id: '1' },
        { nom: 'Alice', id: '2' },
      ];

      const result = Tools.sortByName(items);

      expect(result.map((i) => i.id)).toEqual(['2', '1']);
    });

    it('should sort items with empty/null/undefined nom by id among themselves', () => {
      const items = [
        { nom: '', id: '3' },
        { nom: null as unknown as string, id: '1' },
        { nom: 'Alice', id: '4' },
        { nom: undefined as unknown as string, id: '2' },
      ];

      const result = Tools.sortByName(items);

      expect(result[0].id).toBe('4');
      expect(result.slice(1).map((i) => i.id)).toEqual(['1', '2', '3']);
    });

    it('should return empty array for empty input', () => {
      expect(Tools.sortByName([])).toEqual([]);
    });
  });

  describe('normalizeString', () => {
    it('should remove accents from string', () => {
      expect(Tools.normalizeString('café')).toBe('cafe');
      expect(Tools.normalizeString('résumé')).toBe('resume');
      expect(Tools.normalizeString('naïve')).toBe('naive');
    });

    it('should handle multiple accented characters', () => {
      expect(Tools.normalizeString('éàùïôç')).toBe('eauioc');
      expect(Tools.normalizeString('Élève')).toBe('Eleve');
    });

    it('should return unchanged string without accents', () => {
      expect(Tools.normalizeString('hello')).toBe('hello');
      expect(Tools.normalizeString('test123')).toBe('test123');
    });

    it('should handle empty string', () => {
      expect(Tools.normalizeString('')).toBe('');
    });

    it('should preserve spaces and special characters', () => {
      expect(Tools.normalizeString('Île-de-France')).toBe('Ile-de-France');
      expect(Tools.normalizeString('crème brûlée')).toBe('creme brulee');
    });

    it('should handle uppercase accented characters', () => {
      expect(Tools.normalizeString('ÉLÉPHANT')).toBe('ELEPHANT');
      expect(Tools.normalizeString('À CÔTÉ')).toBe('A COTE');
    });
  });

  describe('valueIncludesTerm', () => {
    it('should return true when value contains term', () => {
      expect(Tools.valueIncludesTerm('Hello World', 'world')).toBe(true);
      expect(Tools.valueIncludesTerm('Hello World', 'Hello')).toBe(true);
      expect(Tools.valueIncludesTerm('Hello World', 'lo Wo')).toBe(true);
    });

    it('should be case insensitive', () => {
      expect(Tools.valueIncludesTerm('Hello World', 'HELLO')).toBe(true);
      expect(Tools.valueIncludesTerm('HELLO WORLD', 'hello')).toBe(true);
      expect(Tools.valueIncludesTerm('HeLLo WoRLd', 'hello world')).toBe(true);
    });

    it('should ignore accents in both value and term', () => {
      expect(Tools.valueIncludesTerm('Café', 'cafe')).toBe(true);
      expect(Tools.valueIncludesTerm('cafe', 'Café')).toBe(true);
      expect(Tools.valueIncludesTerm('Île-de-France', 'ile')).toBe(true);
      expect(Tools.valueIncludesTerm('resume', 'résumé')).toBe(true);
    });

    it('should return false when value does not contain term', () => {
      expect(Tools.valueIncludesTerm('Hello World', 'foo')).toBe(false);
      expect(Tools.valueIncludesTerm('Test', 'testing')).toBe(false);
    });

    it('should handle empty strings', () => {
      expect(Tools.valueIncludesTerm('Hello', '')).toBe(true);
      expect(Tools.valueIncludesTerm('', 'test')).toBe(false);
      expect(Tools.valueIncludesTerm('', '')).toBe(true);
    });

    it('should handle special French characters', () => {
      expect(Tools.valueIncludesTerm('Crème brûlée', 'creme')).toBe(true);
      expect(Tools.valueIncludesTerm('Crème brûlée', 'brulee')).toBe(true);
      expect(Tools.valueIncludesTerm('François', 'francois')).toBe(true);
    });
  });

  describe('roundPercentageTotal', () => {
    it('should round to two digits under 100', () => {
      expect(Tools.roundPercentageTotal(99.994)).toBe(99.99);
      expect(Tools.roundPercentageTotal(42.86)).toBe(42.86);
    });

    it('should cap at 100 when decimal noise exceeds 100', () => {
      expect(Tools.roundPercentageTotal(100.0121)).toBe(100);
      expect(Tools.roundPercentageTotal(100.02)).toBe(100);
      expect(Tools.roundPercentageTotal(100.0199)).toBe(100);
      const sevenEqualShares = Array.from({ length: 7 }, () => 14.285714285714286).reduce(
        (sum, part) => sum + part,
        0,
      );
      expect(Tools.roundPercentageTotal(sevenEqualShares)).toBe(100);
      expect(Tools.roundPercentageTotal(42.86 + 14.29 * 4)).toBe(100);
    });

    it('should keep exact 100', () => {
      expect(Tools.roundPercentageTotal(100)).toBe(100);
    });
  });
});

describe('parseInteger', () => {
  it('should return the number if already a number', () => {
    expect(parseInteger(42)).toBe(42);
    expect(parseInteger(0)).toBe(0);
    expect(parseInteger(-10)).toBe(-10);
  });

  it('should parse a string to integer', () => {
    expect(parseInteger('42')).toBe(42);
    expect(parseInteger('0')).toBe(0);
    expect(parseInteger('-10')).toBe(-10);
  });

  it('should parse string with decimals to integer (truncate)', () => {
    expect(parseInteger('42.5')).toBe(42);
    expect(parseInteger('10.9')).toBe(10);
  });

  it('should return null for non-parseable values', () => {
    expect(parseInteger(null)).toBeNull();
    expect(parseInteger(undefined)).toBeNull();
    expect(parseInteger({})).toBeNull();
    expect(parseInteger([])).toBeNull();
  });

  it('should handle NaN from parseInt', () => {
    const result = parseInteger('abc');
    expect(result).toBeNaN();
  });

  it('should handle large numbers', () => {
    expect(parseInteger('999999999')).toBe(999999999);
    expect(parseInteger(999999999)).toBe(999999999);
  });
});

describe('parseDecimal', () => {
  it('should return the number if already a number', () => {
    expect(parseDecimal(42.5)).toBe(42.5);
    expect(parseDecimal(0)).toBe(0);
    expect(parseDecimal(-10.25)).toBe(-10.25);
  });

  it('should parse a string with dot separator', () => {
    expect(parseDecimal('42.5')).toBe(42.5);
    expect(parseDecimal('0.0')).toBe(0);
    expect(parseDecimal('-10.25')).toBe(-10.25);
  });

  it('should parse a string with comma separator', () => {
    expect(parseDecimal('42,5')).toBe(42.5);
    expect(parseDecimal('150,5')).toBe(150.5);
    expect(parseDecimal('-10,25')).toBe(-10.25);
  });

  it('should return null for non-parseable values', () => {
    expect(parseDecimal(null)).toBeNull();
    expect(parseDecimal(undefined)).toBeNull();
    expect(parseDecimal({})).toBeNull();
    expect(parseDecimal([])).toBeNull();
  });

  it('should handle NaN from parseFloat', () => {
    const result = parseDecimal('xyz');
    expect(result).toBeNaN();
  });

  it('should handle large decimal numbers', () => {
    expect(parseDecimal('999999.999')).toBe(999999.999);
    expect(parseDecimal('999999,999')).toBe(999999.999);
  });

  it('should handle numbers with multiple decimals', () => {
    expect(parseDecimal('3.14159')).toBe(3.14159);
    expect(parseDecimal('3,14159')).toBe(3.14159);
  });

  it('should handle zero values correctly', () => {
    expect(parseDecimal('0')).toBe(0);
    expect(parseDecimal('0.0')).toBe(0);
    expect(parseDecimal('0,0')).toBe(0);
  });
});

describe('formatDateToISO', () => {
  it('should format date to ISO string (yyyy-MM-dd)', () => {
    const date = new Date('2024-01-15T12:30:45.000Z');
    const formatted = formatDateWithoutTime(date);

    expect(formatted).toBe('2024-01-15');
  });

  it('should handle different dates', () => {
    const date1 = new Date(Date.UTC(2023, 11, 31, 12, 0, 0));
    const date2 = new Date(Date.UTC(2024, 0, 1, 12, 0, 0));

    expect(formatDateWithoutTime(date1)).toBe('2023-12-31');
    expect(formatDateWithoutTime(date2)).toBe('2024-01-01');
  });

  it('should format date with single digit month and day', () => {
    const date = new Date('2024-03-05T10:00:00.000Z');
    const formatted = formatDateWithoutTime(date);

    expect(formatted).toBe('2024-03-05');
  });

  it('should handle leap year dates', () => {
    const date = new Date('2024-02-29T12:00:00.000Z');
    const formatted = formatDateWithoutTime(date);

    expect(formatted).toBe('2024-02-29');
  });

  it('should only return date part without time', () => {
    const dateWithTime = new Date('2024-06-15T14:30:45.123Z');
    const formatted = formatDateWithoutTime(dateWithTime);

    expect(formatted).not.toContain('T');
    expect(formatted).not.toContain(':');
    expect(formatted.split('-').length).toBe(3);
  });

  it('should handle dates from different timezones consistently', () => {
    const date = new Date(Date.UTC(2024, 5, 15, 12, 0, 0));
    const formatted = formatDateWithoutTime(date);

    expect(formatted).toBe('2024-06-15');
  });
});
