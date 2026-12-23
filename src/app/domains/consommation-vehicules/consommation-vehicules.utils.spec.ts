import { ConsommationVehiculesUtils } from './consommation-vehicules.utils';

describe('ConsommationVehiculesUtils', () => {
  describe('consommationVehiculesYears', () => {
    it('should return an array of years starting from 2021', () => {
      const years = ConsommationVehiculesUtils.consommationVehiculesYears();

      expect(years[0]).toBe(2021);
    });

    it('should not include the current year', () => {
      const years = ConsommationVehiculesUtils.consommationVehiculesYears();
      const currentYear = new Date().getFullYear();

      expect(years).not.toContain(currentYear);
    });

    it('should end at the year before the current year', () => {
      const years = ConsommationVehiculesUtils.consommationVehiculesYears();
      const currentYear = new Date().getFullYear();

      expect(years[years.length - 1]).toBe(currentYear - 1);
    });

    it('should return consecutive years', () => {
      const years = ConsommationVehiculesUtils.consommationVehiculesYears();

      for (let i = 1; i < years.length; i++) {
        expect(years[i]).toBe(years[i - 1] + 1);
      }
    });
  });
});
