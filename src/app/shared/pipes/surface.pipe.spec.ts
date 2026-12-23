import { TestBed } from '@angular/core/testing';
import { LOCALE_ID, ɵregisterLocaleData } from '@angular/core';
import localeFr from '@angular/common/locales/fr';
import { SurfacePipe } from './surface.pipe';

describe('SurfacePipe', () => {
  let surface: SurfacePipe;

  beforeAll(() => {
    ɵregisterLocaleData(localeFr);
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SurfacePipe, { provide: LOCALE_ID, useValue: 'fr-FR' }],
    });
    surface = TestBed.inject(SurfacePipe);
  });

  it('should create', () => {
    expect(surface).toBeTruthy();
  });

  describe('with default format (1.0-0)', () => {
    it('should format small surfaces without decimals', () => {
      expect(surface.transform(25)).toBe('25 m²');
      expect(surface.transform(99.9)).toBe('100 m²');
    });

    it('should format medium surfaces with thousands separator', () => {
      expect(surface.transform(1234)).toBe('1\u202f234 m²');
      expect(surface.transform(1234.6)).toBe('1\u202f235 m²');
    });

    it('should format large surfaces correctly', () => {
      expect(surface.transform(10000)).toBe('10\u202f000 m²');
      expect(surface.transform(123456.789)).toBe('123\u202f457 m²');
    });

    it('should handle edge cases', () => {
      expect(surface.transform(0)).toBe('0 m²');
      expect(surface.transform(0.4)).toBe('0 m²');
      expect(surface.transform(0.5)).toBe('1 m²');
      expect(surface.transform(0.9)).toBe('1 m²');
    });

    it('should handle string inputs', () => {
      expect(surface.transform('1234.5')).toBe('1\u202f235 m²');
      expect(surface.transform('0.7')).toBe('1 m²');
    });
  });

  it('should return null for invalid inputs', () => {
    expect(surface.transform(null)).toBeNull();
    expect(surface.transform(undefined)).toBeNull();
    expect(surface.transform('invalid')).toBeNull();
    expect(surface.transform('')).toBeNull();
  });
});
