import { isRecord, readNumber, readString, readStringArray } from './record.utils';

describe('isRecord', () => {
  it('accepts an object', () => {
    expect(isRecord({ a: 1 })).toBe(true);
  });

  it('rejects null and primitives', () => {
    expect(isRecord(null)).toBe(false);
    expect(isRecord('text')).toBe(false);
    expect(isRecord(1)).toBe(false);
  });
});

describe('readString', () => {
  it('returns the first non-empty string, trimmed', () => {
    expect(readString({ nom: '  Mairie  ', name: 'other' }, ['nom', 'name'])).toBe(
      'Mairie',
    );
  });

  it('skips missing or blank keys', () => {
    expect(readString({ nom: '  ', name: 'Hotel de ville' }, ['nom', 'name'])).toBe(
      'Hotel de ville',
    );
    expect(readString({ nom: 12 }, ['nom'])).toBeNull();
  });
});

describe('readStringArray', () => {
  it('keeps only strings', () => {
    expect(
      readStringArray(['sites_batiments:read', 1, null, 'energies_pdl:read']),
    ).toEqual(['sites_batiments:read', 'energies_pdl:read']);
  });

  it('returns an empty array when the value is not a list', () => {
    expect(readStringArray({ global: ['sites_batiments:read'] })).toEqual([]);
    expect(readStringArray(null)).toEqual([]);
  });
});

describe('readNumber', () => {
  it('returns a finite number', () => {
    expect(readNumber(60)).toBe(60);
    expect(readNumber(0)).toBe(0);
  });

  it('rejects anything else', () => {
    expect(readNumber('60')).toBeNull();
    expect(readNumber(Number.NaN)).toBeNull();
    expect(readNumber(null)).toBeNull();
  });
});
