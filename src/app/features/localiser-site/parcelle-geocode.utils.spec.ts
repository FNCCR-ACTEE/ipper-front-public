import { Site } from '@domains/sites/sites.models';
import {
  getDepartmentCodeFromInsee,
  getSiteParcelleReferences,
  parseReferenceCadastrale,
} from './parcelle-geocode.utils';

describe('parcelle-geocode.utils', () => {
  describe('parseReferenceCadastrale', () => {
    it('should parse a standard IDU', () => {
      expect(parseReferenceCadastrale('77284000BN0084')).toEqual({
        departmentcode: '77',
        municipalitycode: '284',
        section: 'BN',
        number: '84',
      });
    });

    it('should return null for invalid references', () => {
      expect(parseReferenceCadastrale('77284')).toBeNull();
    });
  });

  describe('getDepartmentCodeFromInsee', () => {
    it('should handle overseas departments', () => {
      expect(getDepartmentCodeFromInsee('97100')).toBe('971');
    });

    it('should handle Corsica', () => {
      expect(getDepartmentCodeFromInsee('2A004')).toBe('2A');
    });
  });

  describe('getSiteParcelleReferences', () => {
    it('should prefer structured parcelles over import text', () => {
      const site = {
        parcelles: [{ referenceCadastrale: '77284000BN0084' }],
        parcellesImport: '77284000BN0090',
      } as Site;

      expect(getSiteParcelleReferences(site)).toEqual(['77284000BN0084']);
    });

    it('should fallback to parcellesImport', () => {
      const site = {
        parcelles: [],
        parcellesImport: '77284000BN0084, 77284000BN0090',
      } as unknown as Site;

      expect(getSiteParcelleReferences(site)).toEqual([
        '77284000BN0084',
        '77284000BN0090',
      ]);
    });
  });
});
