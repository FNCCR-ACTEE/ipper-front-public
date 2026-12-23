import { metadata, REQUIRED, requiredError, validate } from '@angular/forms/signals';
import type { FieldContext, SchemaPath, SchemaPathRules } from '@angular/forms/signals';
import { getMessageError } from './error-messages';

type SupportedPath = SchemaPath<string, SchemaPathRules.Supported>;
type BooleanFieldPath = SchemaPath<boolean | null | undefined, SchemaPathRules.Supported>;
type BooleanFieldContext = FieldContext<boolean | null | undefined>;
type DateFieldPath = SchemaPath<Date | null, SchemaPathRules.Supported>;

const FORBIDDEN_SPECIAL_CHARS_PATTERN = /[<>{}[\];:/\\&$|=*?"@]/;
const GPS_PATTERN = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;
const SIREN_PATTERN = /^(\d{9}|\d{3} \d{3} \d{3})$/;
const YEAR_PATTERN = /^\d{4}$/;
/** Identifiant PDL électricité / gaz : lettres, chiffres et tiret uniquement. */
export const PDL_IDENTIFIER_PATTERN = /^[a-zA-Z0-9-]+$/;
export const PDL_IDENTIFIER_MIN_LENGTH = 5;
export const PDL_IDENTIFIER_MAX_LENGTH = 30;

export function positiveNumber(path: SupportedPath): void {
  validate(path, ({ value }) => {
    if (value === null || value === undefined) {
      return undefined;
    }
    const v = parseFloat(value());
    return v < 0 ? { kind: 'positiveNumberRequired' } : undefined;
  });
}

export function maxDecimals(path: SupportedPath, max: number): void {
  validate(path, ({ value }) => {
    const v = value();
    if (v === null || v === undefined || v === '') return undefined;
    const parts = String(v).replace(',', '.').split('.');
    return parts[1]?.length > max ? { kind: 'maxDecimals' } : undefined;
  });
}

export function integer(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (v === null || v === undefined || v === '') return undefined;
    const n = Number(v);
    return !Number.isInteger(n)
      ? { kind: 'integerRequired', message: getMessageError('ER_013') }
      : undefined;
  });
}

export function forbiddenSpecialChars(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    return FORBIDDEN_SPECIAL_CHARS_PATTERN.test(v)
      ? { kind: 'forbiddenSpecialChars', message: getMessageError('ER_008') }
      : null;
  });
}

/**
 * Valide un identifiant PDL électricité / gaz naturel :
 * lettres, chiffres et tiret (-) uniquement (ER_038).
 */
export function alphanumericWithHyphen(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    return PDL_IDENTIFIER_PATTERN.test(v)
      ? null
      : { kind: 'invalidPdlIdentifierFormat', message: getMessageError('ER_038') };
  });
}

export function nonNegativeInteger(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    const parsed = Number(v);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
      return { kind: 'integerRequired', message: getMessageError('ER_013') };
    }
    if (parsed < 0) {
      return { kind: 'min', message: getMessageError('ER_009') };
    }
    return null;
  });
}

/**
 * Required validator for boolean fields. The built-in `required()` from
 * `@angular/forms/signals` treats `false` as missing (its internal `isEmpty`
 * returns `true` for `false`), which is inconsistent with Reactive Forms.
 * See Angular issues #63624 and #68509.
 *
 * Sets the `REQUIRED` metadata (so UI affordances like the required asterisk
 * still light up) and adds a validator that only rejects `null` / `undefined`.
 */
export function booleanRequired(
  path: BooleanFieldPath,
  options?: {
    when?: (ctx: BooleanFieldContext) => boolean;
    message?: string;
  },
): void {
  metadata(path, REQUIRED, (ctx) => (options?.when ? options.when(ctx) : true));
  validate(path, (ctx) => {
    if (options?.when && !options.when(ctx)) return null;
    const v = ctx.value();
    if (v === null || v === undefined) {
      return requiredError({ message: options?.message });
    }
    return null;
  });
}

export function gpsCoordinates(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;

    const match = v.match(GPS_PATTERN);
    if (!match) {
      return { kind: 'invalidGpsFormat', message: getMessageError('ER_017') };
    }

    const latitude = Number(match[1]);
    const longitude = Number(match[2]);

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return { kind: 'invalidGpsFormat', message: getMessageError('ER_017') };
    }

    if (latitude < -90 || latitude > 90) {
      return { kind: 'invalidLatitudeRange', message: getMessageError('ER_018') };
    }

    if (longitude < -180 || longitude > 180) {
      return { kind: 'invalidLongitudeRange', message: getMessageError('ER_019') };
    }

    return null;
  });
}

/** ER_023 — la saisie doit être un nombre. */
export function numberFormat(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    return Number.isNaN(Number(v))
      ? { kind: 'notANumber', message: getMessageError('ER_023') }
      : null;
  });
}

/** ER_047 — la valeur doit être supérieure ou égale à `minValue`. */
export function minNumber(path: SupportedPath, minValue: number): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    const parsed = Number(v);
    // Format invalide : c'est `numberFormat` qui remonte l'erreur.
    if (Number.isNaN(parsed)) return null;
    return parsed < minValue
      ? { kind: 'min', message: getMessageError('ER_047', { min: minValue }) }
      : null;
  });
}

/**
 * ER_048 — la valeur doit être inférieure ou égale à `maxValue`. Pendant de `minNumber` pour
 * les champs numériques saisis en texte (le `max()` natif n'accepte que `number | null`).
 */
export function maxNumber(path: SupportedPath, maxValue: number): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    const parsed = Number(v);
    // Format invalide : c'est `numberFormat` qui remonte l'erreur.
    if (Number.isNaN(parsed)) return null;
    return parsed > maxValue
      ? { kind: 'max', message: getMessageError('ER_048', { max: maxValue }) }
      : null;
  });
}

/**
 * Compare la valeur à celle d'un autre champ numérique du même formulaire.
 * Les champs vides ou au format invalide sont ignorés : ce sont `required` /
 * `numberFormat` qui remontent l'erreur dans ces cas.
 */
function compareToNumberOfField(
  path: SupportedPath,
  otherPath: SupportedPath,
  options: { kind: string; message: string },
  isInvalid: (value: number, other: number) => boolean,
): void {
  validate(path, ({ value, valueOf }) => {
    const v = value();
    const other = valueOf(otherPath);
    if (!v || !other) return null;
    const parsed = Number(v);
    const parsedOther = Number(other);
    if (Number.isNaN(parsed) || Number.isNaN(parsedOther)) return null;
    return isInvalid(parsed, parsedOther)
      ? { kind: options.kind, message: options.message }
      : null;
  });
}

/** La valeur ne peut pas dépasser celle d'un autre champ numérique du même formulaire. */
export function maxNumberOfField(
  path: SupportedPath,
  otherPath: SupportedPath,
  options: { kind: string; message: string },
): void {
  compareToNumberOfField(path, otherPath, options, (value, other) => value > other);
}

/** La valeur ne peut pas être inférieure à celle d'un autre champ numérique du même formulaire. */
export function minNumberOfField(
  path: SupportedPath,
  otherPath: SupportedPath,
  options: { kind: string; message: string },
): void {
  compareToNumberOfField(path, otherPath, options, (value, other) => value < other);
}

/** ER_016 — année au format AAAA. */
export function yearFormat(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    return YEAR_PATTERN.test(v)
      ? null
      : { kind: 'yearFormat', message: getMessageError('ER_016') };
  });
}

/** ER_024 — l'année ne peut pas dépasser l'année en cours. */
export function maxCurrentYear(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    const year = Number(v);
    if (Number.isNaN(year)) return null;
    return year > new Date().getFullYear()
      ? { kind: 'maxCurrentYear', message: getMessageError('ER_024') }
      : null;
  });
}

/**
 * Rejette une valeur déjà présente dans `existingValues`.
 * Comparaison insensible à la casse et aux espaces de bord.
 */
export function unique(
  path: SupportedPath,
  existingValues: (ctx: FieldContext<string>) => string[],
  options: { kind: string; message: string },
): void {
  validate(path, (ctx) => {
    const v = ctx.value().trim().toLowerCase();
    if (!v) return null;
    const isTaken = existingValues(ctx).some(
      (existing) => existing.trim().toLowerCase() === v,
    );
    return isTaken ? { kind: options.kind, message: options.message } : null;
  });
}

/** ER_025 — la date ne peut pas être postérieure à `max`. */
export function maxDate(
  path: DateFieldPath,
  max: Date,
  options?: { message?: string },
): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    return v > max
      ? { kind: 'maxDate', message: options?.message ?? getMessageError('ER_025') }
      : null;
  });
}

/** ER_015 — la date de fin doit être postérieure à la date de début. */
export function dateRange(
  startPath: DateFieldPath,
  endPath: DateFieldPath,
  options?: { message?: string },
): void {
  validate(endPath, ({ value, valueOf }) => {
    const end = value();
    const start = valueOf(startPath);
    if (!start || !end) return null;
    return start < end
      ? null
      : { kind: 'dateRange', message: options?.message ?? getMessageError('ER_015') };
  });
}

export function isValidSiren(value: string): boolean {
  return SIREN_PATTERN.test(value);
}

export function siren(path: SupportedPath): void {
  validate(path, ({ value }) => {
    const v = value();
    if (!v) return null;
    return isValidSiren(v)
      ? null
      : { kind: 'invalidSirenFormat', message: getMessageError('ER_032') };
  });
}
