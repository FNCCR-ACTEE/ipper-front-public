import {
  AbstractControl,
  AsyncValidatorFn,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { from, map, Observable, of, switchMap, timer } from 'rxjs';
import { OpApiService } from '@domains/op/op.api';
import { formatPeriodLabel, getPreviousPeriod } from '@shared/tools/tools';

/**
 * Test the format of a SIREN
 */
export function sirenValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) {
    return null;
  }
  const valid = new RegExp(/^(\d{9}|\d{3}[ ]\d{3}[ ]\d{3})$/, 'g').test(control.value);
  return valid ? null : { invalidSiren: { value: control.value } };
}

export function dateRangeValidator(
  startControlName: string,
  endControlName: string,
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const start = control.get(startControlName)?.value;
    const end = control.get(endControlName)?.value;

    if (!start || !end) {
      return null; // Ne valide pas si l'une des dates est absente
    }

    return start < end ? null : { dateRange: { start, end } };
  };
}

export function dateMaxValidatorFromSiblingControl(controlName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const start = control.value;
    const end = control.parent?.get(controlName)?.value;

    if (!start || !end) {
      return null; // Ne valide pas si l'une des dates est absente
    }

    return start < end ? null : { dateRange: { start, end } };
  };
}

export function dateMinValidatorFromSiblingControl(controlName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const start = control.parent?.get(controlName)?.value;
    const end = control.value;

    if (!start || !end) {
      return null; // Ne valide pas si l'une des dates est absente
    }

    return start < end ? null : { dateRange: { start, end } };
  };
}

export function maxDateValidator(maxDate: Date): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;

    const inputDate = new Date(control.value);
    return inputDate > maxDate ? { maxDate: { max: maxDate, actual: inputDate } } : null;
  };
}

/**
 * Validates that a text does not contain forbidden special characters.
 * Forbidden characters (ER_008):
 * < > { } [ ] ; : / \ & $ | = * ? " @
 */
export function forbiddenSpecialCharsValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const value = control.value as string | null | undefined;
  if (!value) {
    return null;
  }

  const forbiddenPattern = /[<>{}[\];:/\\&$|=*?"@]/;

  return forbiddenPattern.test(value)
    ? {
        forbiddenSpecialChars: {
          value,
        },
      }
    : null;
}

/**
 * Validates GPS coordinates with multiple error levels:
 * - ER_017: invalid global format (not "latitude,longitude")
 * - ER_018: latitude out of [-90, 90]
 * - ER_019: longitude out of [-180, 180]
 */
export function gpsCoordinatesValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const value = control.value as string | null | undefined;

  if (!value) {
    return null;
  }

  const errors: ValidationErrors = {};

  // Basic "lat,lon" format with optional spaces
  const match = value.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);

  if (!match) {
    errors['invalidGpsFormat'] = { value };
    return errors;
  }

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    errors['invalidGpsFormat'] = { value };
    return errors;
  }

  if (latitude < -90 || latitude > 90) {
    errors['invalidLatitudeRange'] = { value: latitude };
  }

  if (longitude < -180 || longitude > 180) {
    errors['invalidLongitudeRange'] = { value: longitude };
  }

  return Object.keys(errors).length ? errors : null;
}

/**
 * Validates that a number has at most N decimal places.
 * Accepts both dot (.) and comma (,) as decimal separators.
 */
export function maxDecimalsValidator(maxDecimals: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    if (value === null || value === undefined || value === '') {
      return null;
    }

    // Convert to string to handle both number and string inputs
    const stringValue = String(value).replace(',', '.');

    // Check if it's a valid number
    const numValue = parseFloat(stringValue);
    if (isNaN(numValue)) {
      return null; // Let other validators handle invalid numbers
    }

    // Extract decimal part
    const parts = stringValue.split('.');
    const decimalPart = parts[1] || '';

    if (decimalPart.length > maxDecimals) {
      return {
        maxDecimals: {
          max: maxDecimals,
          actual: decimalPart.length,
          value,
        },
      };
    }

    return null;
  };
}

/**
 * Validates that a value is a valid decimal number with comma (,) as separator.
 * Returns error if dot (.) is used as separator.
 */
export function decimalValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  if (value === null || value === undefined || value === '') {
    return null;
  }

  const stringValue = String(value);

  // Check if it's a valid decimal format: optional minus, digits with optional comma and decimal digits
  // Authorizing dot & coma
  const decimalPattern = /^-?\d+([,.]\d+)?$/;
  if (!decimalPattern.test(stringValue)) {
    return {
      decimalFormat: {
        value,
      },
    };
  }

  return null;
}

/**
 * Validates that a numeric value is an integer (no decimals).
 * Used to trigger ER_013 (nombre entier requis).
 */
export function integerValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value as number | null | undefined;

  if (value === null || value === undefined) {
    return null;
  }

  // Accept only finite integer numbers
  if (typeof value === 'number' && Number.isInteger(value)) {
    return null;
  }

  const parsed = typeof value === 'string' ? Number(value) : value;
  if (Number.isFinite(parsed) && Number.isInteger(parsed)) {
    return null;
  }

  return {
    integerRequired: {
      value,
    },
  };
}

/**
 * Validates that a numeric value is positive.
 * Used to trigger ER_009 (nombre négatif non autorisé).
 */
export function nonNegativeNumberValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const value = control.value;

  if (value === null || value === undefined) {
    return null;
  }

  const number = parseFloat(value);

  if (number < 0) {
    return {
      positiveNumberRequired: {
        value,
      },
    };
  }

  return null;
}

/**
 * Validates that a value is a valid year format (4 digits).
 * Used to trigger ER_016 (format année AAAA).
 */
export function yearFormatValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  if (value === null || value === undefined || value === '') {
    return null;
  }

  const yearPattern = /\d{4}/;
  if (!yearPattern.test(value) || value.length > 4) {
    return {
      yearFormat: {
        value,
      },
    };
  }

  return null;
}

/**
 * Validates that a value is a valid year (equal or below current year).
 * Used to trigger ER_024 (Date inconnue).
 */
export function maxCurrentYearValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const value = control.value;
  const currentYear = new Date().getFullYear();

  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (value > currentYear) {
    return {
      maxCurrentYear: {
        value,
        maxYear: currentYear + 1,
      },
    };
  }

  return null;
}

/**
 * Validates that a value is a valid number.
 * Used to trigger ER_023 (format incorrect).
 */
export function numberValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  if (value === null || value === undefined || value === '') {
    return null;
  }

  const normalized = String(value).replace(',', '.');
  return isNaN(Number(normalized)) ? { notANumber: { value } } : null;
}

export function uniqueBatimentNameValidator(
  names: (() => string[]) | string[],
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const nom = control.value?.trim().toLowerCase();
    if (!nom) return null;
    const list = typeof names === 'function' ? names() : names;
    const lowerNames = list.map((n) => n.trim().toLowerCase());
    return lowerNames.includes(nom) ? { duplicateBatimentName: true } : null;
  };
}

export function sirenExistsAsyncValidator(opApiService: OpApiService): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value = control.value;
    if (value === null || value === undefined || value === '') return of(null);
    const siren = String(value);
    if (siren.length !== 9) return of(null);
    return timer(300).pipe(
      switchMap(() => from(opApiService.verifyOrganization(siren))),
      map((result) => (result.status === 'not_found' ? { unknownSiren: true } : null)),
    );
  };
}

export function futurePeriodValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const annee = group.get('annee')?.value;
    const mois = group.get('mois')?.value;
    if (annee == null || mois == null) return null;
    const now = new Date();
    const isFutureOrCurrent =
      annee > now.getFullYear() ||
      (annee === now.getFullYear() && mois >= now.getMonth() + 1);
    if (!isFutureOrCurrent) return null;
    const prev = getPreviousPeriod(now);
    return { futurePeriod: { maxPeriod: formatPeriodLabel(prev.annee, prev.mois) } };
  };
}

export class IpperValidators {
  /**
   * Refuse une valeur composée uniquement d'espaces. Renvoie l'erreur `required`
   * pour réutiliser le message « champ obligatoire » déjà affiché par les formulaires.
   */
  static notBlank(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    return typeof value === 'string' && value.length > 0 && value.trim().length === 0
      ? { required: true }
      : null;
  }

  static hasSirenPattern(control: AbstractControl): ValidationErrors | null {
    return sirenValidator(control);
  }

  static futurePeriod(): ValidatorFn {
    return futurePeriodValidator();
  }

  static dateRange(startControlName: string, endControlName: string): ValidatorFn {
    return dateRangeValidator(startControlName, endControlName);
  }

  static dateMinFrom(controlName: string): ValidatorFn {
    return dateMinValidatorFromSiblingControl(controlName);
  }

  static dateMaxFrom(controlName: string): ValidatorFn {
    return dateMaxValidatorFromSiblingControl(controlName);
  }

  static maxDate(maxDate: Date): ValidatorFn {
    return maxDateValidator(maxDate);
  }

  static gpsCoordinates(control: AbstractControl): ValidationErrors | null {
    return gpsCoordinatesValidator(control);
  }

  static noForbiddenSpecialChars(control: AbstractControl): ValidationErrors | null {
    return forbiddenSpecialCharsValidator(control);
  }

  static integer(control: AbstractControl): ValidationErrors | null {
    return integerValidator(control);
  }

  static maxDecimals(max: number): ValidatorFn {
    return maxDecimalsValidator(max);
  }

  static decimal(control: AbstractControl): ValidationErrors | null {
    return decimalValidator(control);
  }

  static positiveNumber(control: AbstractControl): ValidationErrors | null {
    return nonNegativeNumberValidator(control);
  }

  static yearFormat(control: AbstractControl): ValidationErrors | null {
    return yearFormatValidator(control);
  }

  static maxCurrentYear(control: AbstractControl): ValidationErrors | null {
    return maxCurrentYearValidator(control);
  }

  static number(control: AbstractControl): ValidationErrors | null {
    return numberValidator(control);
  }

  static uniqueBatimentName(names: (() => string[]) | string[]): ValidatorFn {
    return uniqueBatimentNameValidator(names);
  }

  static sirenExists(opApiService: OpApiService): AsyncValidatorFn {
    return sirenExistsAsyncValidator(opApiService);
  }
}
