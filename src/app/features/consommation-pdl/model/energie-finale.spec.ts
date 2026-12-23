import { describe, expect, it } from 'vitest';
import { energieFinale, energieFinaleKind } from './energie-finale';

describe('energieFinaleKind', () => {
  it('switches only network gas entered in kWh', () => {
    expect(energieFinaleKind('gaz_naturel', 'kwh')).toBe('gaz');
    expect(energieFinaleKind('gaz_naturel', 'm3')).toBe('none');
    expect(energieFinaleKind('electricite', 'kwh')).toBe('none');
  });

  it('forces final energy for heat and cold networks', () => {
    expect(energieFinaleKind('rcu', 'kwh')).toBe('reseau');
    expect(energieFinaleKind('rfu', 'kwh')).toBe('reseau');
  });
});

describe('energieFinale', () => {
  it('multiplies a non-retained value by the row factor', () => {
    expect(energieFinale(8022, 0.9)).toBeCloseTo(7219.8);
    expect(energieFinale(8022, 1)).toBe(8022);
    expect(energieFinale(8022, undefined)).toBeNull();
    expect(energieFinale(null, 0.9)).toBeNull();
  });
});
