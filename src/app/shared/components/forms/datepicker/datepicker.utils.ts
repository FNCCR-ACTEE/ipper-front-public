import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

export interface DateConstraints {
  minDate: Date | null;
  maxDate: Date | null;
  disabledDates: Date[];
  disabledDays: number[];
}

const DAYS_PER_WEEK = 7;
const MAX_SEARCH_DAYS = 366;

export function isDateSelectable(date: Date, constraints: DateConstraints): boolean {
  const { minDate, maxDate, disabledDates, disabledDays } = constraints;
  const day = startOfDay(date);

  return (
    (!minDate || day >= startOfDay(minDate)) &&
    (!maxDate || day <= startOfDay(maxDate)) &&
    !disabledDays.includes(day.getDay()) &&
    !disabledDates.some((disabledDate) => isSameDay(disabledDate, day))
  );
}

export function getMonthWeeks(month: Date): (Date | null)[][] {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  }).map((day) => (isSameMonth(day, month) ? day : null));

  return Array.from({ length: days.length / DAYS_PER_WEEK }, (_, week) =>
    days.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK),
  );
}

export function getSelectableDaysOfMonth(
  month: Date,
  constraints: DateConstraints,
): Date[] {
  return eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) }).filter(
    (day) => isDateSelectable(day, constraints),
  );
}

export function findSelectableDate(
  from: Date,
  direction: 1 | -1,
  constraints: DateConstraints,
): Date | null {
  for (let offset = 0; offset <= MAX_SEARCH_DAYS; offset++) {
    const date = addDays(from, offset * direction);
    if (isDateSelectable(date, constraints)) return date;
  }
  return null;
}
