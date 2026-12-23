import {
  DateConstraints,
  findSelectableDate,
  getMonthWeeks,
  getSelectableDaysOfMonth,
  isDateSelectable,
} from '@shared/components/forms/datepicker/datepicker.utils';

const NO_CONSTRAINTS: DateConstraints = {
  minDate: null,
  maxDate: null,
  disabledDates: [],
  disabledDays: [],
};

describe('datepicker utils', () => {
  describe('isDateSelectable', () => {
    const constraints: DateConstraints = {
      minDate: new Date(2026, 11, 8, 18, 30),
      maxDate: new Date(2026, 11, 23),
      disabledDates: [new Date(2026, 11, 10, 12)],
      disabledDays: [0],
    };

    it.each([
      ['the day before the min date', new Date(2026, 11, 7), false],
      ['the min date', new Date(2026, 11, 8), true],
      ['the max date', new Date(2026, 11, 23, 23, 59), true],
      ['the day after the max date', new Date(2026, 11, 24), false],
      ['a disabled date', new Date(2026, 11, 10), false],
      ['a disabled day of the week', new Date(2026, 11, 13), false],
    ])('should handle %s', (_name, date, expected) => {
      expect(isDateSelectable(date, constraints)).toBe(expected);
    });

    it('should accept any date without constraints', () => {
      expect(isDateSelectable(new Date(1950, 0, 1), NO_CONSTRAINTS)).toBe(true);
    });
  });

  describe('getMonthWeeks', () => {
    it.each([
      ['4 weeks', new Date(2027, 1, 1), 4],
      ['5 weeks', new Date(2026, 11, 1), 5],
      ['6 weeks', new Date(2026, 7, 1), 6],
    ])('should split a month over %s of 7 days', (_name, month, expected) => {
      const weeks = getMonthWeeks(month);

      expect(weeks).toHaveLength(expected);
      expect(weeks.every((week) => week.length === 7)).toBe(true);
    });

    it('should leave the days of the other months empty', () => {
      const weeks = getMonthWeeks(new Date(2026, 11, 1));

      expect(weeks[0].map((day) => day?.getDate() ?? null)).toEqual([
        null,
        1,
        2,
        3,
        4,
        5,
        6,
      ]);
      expect(weeks[4].slice(4)).toEqual([null, null, null]);
    });
  });

  describe('getSelectableDaysOfMonth', () => {
    it('should include 29 February on leap years', () => {
      expect(getSelectableDaysOfMonth(new Date(2028, 1, 1), NO_CONSTRAINTS)).toHaveLength(
        29,
      );
    });

    it('should be empty for a month out of the bounds', () => {
      const constraints = { ...NO_CONSTRAINTS, maxDate: new Date(2026, 11, 23) };

      expect(getSelectableDaysOfMonth(new Date(2027, 0, 1), constraints)).toEqual([]);
    });
  });

  describe('findSelectableDate', () => {
    const FRIDAY = new Date(2026, 11, 18);
    const SATURDAY = new Date(2026, 11, 19);
    const withoutWeekends = { ...NO_CONSTRAINTS, disabledDays: [0, 6] };

    it('should return the starting date when it is selectable', () => {
      expect(findSelectableDate(FRIDAY, 1, withoutWeekends)).toEqual(FRIDAY);
    });

    it('should search in the given direction', () => {
      expect(findSelectableDate(SATURDAY, 1, withoutWeekends)).toEqual(
        new Date(2026, 11, 21),
      );
      expect(findSelectableDate(SATURDAY, -1, withoutWeekends)).toEqual(FRIDAY);
    });

    it('should return null when no date is selectable', () => {
      const constraints = { ...NO_CONSTRAINTS, maxDate: FRIDAY };

      expect(findSelectableDate(SATURDAY, 1, constraints)).toBeNull();
    });
  });
});
