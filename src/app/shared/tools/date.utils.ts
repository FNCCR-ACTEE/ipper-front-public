export type DateType = 'date' | 'month' | 'year';
export type DateValidationError = 'invalidFormat' | 'invalidDate';

export const DATE_VALIDATOR_REGEXP = /^\d{2}([-/.])\d{2}\1\d{4}$/;
export const MONTH_VALIDATOR_REGEXP = /^\d{2}\/\d{4}$/;
export const YEAR_VALIDATOR_REGEXP = /^\d{4}$/;

export const MAX_YEAR_RANGE_LENGTH = 100;

export function formatDate(date: Date, type: DateType): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear().toString();

  switch (type) {
    case 'date':
      return `${day}/${month}/${year}`;
    case 'month':
      return `${month}/${year}`;
    case 'year':
      return year;
  }
}

export function validateDateInput(
  value: string,
  type: DateType,
): DateValidationError | null {
  const validationRegexp =
    type === 'date'
      ? DATE_VALIDATOR_REGEXP
      : type === 'month'
        ? MONTH_VALIDATOR_REGEXP
        : YEAR_VALIDATOR_REGEXP;

  if (!validationRegexp.test(value)) return 'invalidFormat';

  const { day, month, year } = getYearParts(value, type);
  const date = new Date(year, month, day);
  const today = new Date();

  if (
    date.getDate() !== day ||
    date.getMonth() !== month ||
    date.getFullYear() !== year ||
    year > today.getFullYear() + MAX_YEAR_RANGE_LENGTH ||
    year < today.getFullYear() - MAX_YEAR_RANGE_LENGTH
  )
    return 'invalidDate';

  return null;
}

export function parseDate(value: string, type: DateType): Date | null {
  if (!value || validateDateInput(value, type) !== null) return null;

  const { day, month, year } = getYearParts(value, type) ?? {};

  return new Date(year, month, day);
}

function getYearParts(
  value: string,
  type: DateType,
): { year: number; month: number; day: number } {
  const parts = value.split(/[/\-.]/);
  const day = type === 'date' ? Number(parts.shift()) : 1;
  const month = type !== 'year' ? Number(parts.shift()) - 1 : 0;
  const year = Number(parts.shift());

  return { day, month, year };
}
