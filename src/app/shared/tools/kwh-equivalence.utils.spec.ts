import { describe, expect, it } from 'vitest';
import {
  axisUnitLabel,
  displayUnit,
  equivalenceUnit,
  isEquivalenceExcluded,
  isGazPcsInput,
  kwhEquivalenceTooltip,
} from './kwh-equivalence.utils';

describe('kwhEquivalenceTooltip', () => {
  it('should phrase the fioul factor with the tertiary decree suffix', () => {
    expect(kwhEquivalenceTooltip('fioul_domestique', 'litre', 9.97)).toBe(
      '1 L de fioul = 9,97 kWh (coefficient de l’arrêté tertiaire).',
    );
  });

  it('should shorten wood and gas names and keep the unit of the PDL', () => {
    expect(kwhEquivalenceTooltip('plaquettes_industrie', 'kg', 2.2)).toBe(
      '1 kg de plaquettes = 2,2 kWh (coefficient de l’arrêté tertiaire).',
    );
    expect(kwhEquivalenceTooltip('plaquettes_forestieres', 'kg', 2.7)).toContain(
      '1 kg de plaquettes = 2,7 kWh',
    );
    expect(kwhEquivalenceTooltip('pellets', 'kg', 4.6)).toContain(
      '1 kg de granulés = 4,6 kWh',
    );
    expect(kwhEquivalenceTooltip('bois_buches', 'stere', 1680).replace(/\s/g, ' ')).toBe(
      '1 stère de bûches = 1 680 kWh (coefficient de l’arrêté tertiaire).',
    );
    expect(kwhEquivalenceTooltip('propane', 'kg', 12.66)).toContain(
      '1 kg de propane = 12,66 kWh',
    );
    expect(kwhEquivalenceTooltip('propane', 'm3', 23.7)).toContain(
      '1 m³ de propane = 23,7 kWh',
    );
    expect(kwhEquivalenceTooltip('butane', 'm3', 30.45)).toContain(
      '1 m³ de butane = 30,45 kWh',
    );
    expect(kwhEquivalenceTooltip('gaz_naturel_liquefie', 'kg', 12.553)).toContain(
      '1 kg de GNL = 12,553 kWh',
    );
    expect(
      kwhEquivalenceTooltip('pellets', 'kg', 4.6, 'Bois - Granulés (pellets)'),
    ).toContain('1 kg de granulés = 4,6 kWh');
    expect(kwhEquivalenceTooltip('gaz_naturel', 'kwh', 0.9)).toContain(
      '1 kWh PCS = 0,9 kWh PCI.',
    );
  });
});

describe('energy equivalence rules', () => {
  it('keeps gas entered in kWh PCS and counted in kWh PCI', () => {
    expect(isGazPcsInput('gaz_naturel', 'kwh')).toBe(true);
    expect(isGazPcsInput('gaz_naturel', 'm3')).toBe(false);
    expect(isGazPcsInput('electricite', 'kwh')).toBe(false);
    expect(displayUnit('gaz_naturel', 'kwh')).toBe('kWh PCS');
    expect(equivalenceUnit('gaz_naturel', 'kwh')).toBe('kWh PCI');
    expect(equivalenceUnit('fioul_domestique', 'litre')).toBe('kWh');
  });

  it('excludes electricity, water, coal and delivered energy already in kWh', () => {
    expect(isEquivalenceExcluded('electricite', 'kwh', false)).toBe(true);
    expect(isEquivalenceExcluded('eau', 'm3', false)).toBe(true);
    expect(isEquivalenceExcluded('charbon_agglomeres_briquettes', 'kg', true)).toBe(true);
    expect(isEquivalenceExcluded('fioul_domestique', 'kwh', true)).toBe(true);
    expect(isEquivalenceExcluded('fioul_domestique', 'litre', true)).toBe(false);
    expect(isEquivalenceExcluded('gaz_naturel', 'kwh', false)).toBe(false);
  });
});

describe('axisUnitLabel', () => {
  it('should spell litres on the axis and keep the other short labels', () => {
    expect(axisUnitLabel('litre')).toBe('Litres');
    expect(axisUnitLabel('kwh')).toBe('kWh');
    expect(axisUnitLabel('m3')).toBe('m³');
  });
});
