import { isIsolatedLineChartValue, toLineChartSeriesData } from './line-chart.utils';

describe('line-chart.utils', () => {
  describe('isIsolatedLineChartValue', () => {
    it('should treat a single filled month as isolated', () => {
      const values = [null, 12, null];

      expect(isIsolatedLineChartValue(values, 1)).toBe(true);
    });

    it('should not treat consecutive months as isolated', () => {
      const values = [10, 12, null];

      expect(isIsolatedLineChartValue(values, 0)).toBe(false);
      expect(isIsolatedLineChartValue(values, 1)).toBe(false);
    });

    it('should treat non-consecutive months as isolated', () => {
      const values = [10, null, 8];

      expect(isIsolatedLineChartValue(values, 0)).toBe(true);
      expect(isIsolatedLineChartValue(values, 2)).toBe(true);
    });
  });

  describe('toLineChartSeriesData', () => {
    it('should show a symbol only on isolated points', () => {
      expect(toLineChartSeriesData([null, 12, 8, null, 3])).toEqual([
        null,
        { value: 12, symbolSize: 0 },
        { value: 8, symbolSize: 0 },
        null,
        { value: 3, symbolSize: 10 },
      ]);
    });
  });
});
