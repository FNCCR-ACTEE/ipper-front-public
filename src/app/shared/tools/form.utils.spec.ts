import { parseInputNumber, parseOptionalInputNumber } from './form.utils';

describe('parseInputNumber', () => {
  it('parse un nombre simple', () => {
    expect(parseInputNumber('12')).toBe(12);
  });

  it('retire une virgule traînante', () => {
    expect(parseInputNumber('12,')).toBe(12);
  });

  it('retire un point traînant', () => {
    expect(parseInputNumber('12.')).toBe(12);
  });

  it('retourne 0 pour une chaîne vide', () => {
    expect(parseInputNumber('')).toBe(0);
  });

  it('retourne 0 pour une valeur invalide', () => {
    expect(parseInputNumber('abc')).toBe(0);
  });

  it('parse un décimal valide', () => {
    expect(parseInputNumber('12.5')).toBe(12.5);
  });
});

describe('parseOptionalInputNumber', () => {
  it('returns null for an empty or blank input', () => {
    expect(parseOptionalInputNumber('')).toBeNull();
    expect(parseOptionalInputNumber('  ')).toBeNull();
  });

  it('parses a filled input like parseInputNumber', () => {
    expect(parseOptionalInputNumber('0')).toBe(0);
    expect(parseOptionalInputNumber('1998')).toBe(1998);
    expect(parseOptionalInputNumber('12,')).toBe(12);
  });
});
