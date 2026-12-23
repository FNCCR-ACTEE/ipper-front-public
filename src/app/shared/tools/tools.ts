import { HttpParams } from '@angular/common/http';
import { MultiPolygon, Polygon } from 'geojson';
import { multiPolygon, polygon } from '@turf/turf';
import isEqual from 'lodash/isEqual';
import orderBy from 'lodash/orderBy';

export class Tools {
  public static isDefined(value?: unknown): boolean {
    return value !== undefined && value !== null;
  }

  public static getSirenFromSiret(siret: string): string {
    return siret.replaceAll(' ', '').substring(0, 9);
  }

  public static normalizeSiren(value: string | null | undefined): string {
    return value?.replaceAll(' ', '') ?? '';
  }

  public static formatSiren(sirenOrSiret: string): string {
    const cleaned = sirenOrSiret.replaceAll(' ', '');
    const siren = cleaned.length > 9 ? cleaned.substring(0, 9) : cleaned;
    return siren.replace(/(\d{3})(?=\d)/g, '$1 ');
  }

  public static formatSiret(siret: string): string {
    const cleaned = siret.replaceAll(' ', '');
    const nic = cleaned.substring(9);
    const siren = Tools.formatSiren(cleaned);
    return nic ? `${siren} ${nic}` : siren;
  }

  /**
   * Retourne 'true' si la valeur n'est pas null, undefined ou une chaîne de caractère vide
   */
  public static valueIsFilled(value: unknown): boolean {
    return value !== null && value !== undefined && value !== '';
  }

  public static getInitials(value: string): string {
    const words = value.trim().split(/\s+/);
    if (words.length === 0 || words[0] === '') return '';
    return words
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  /**
   * Convertit un Polygon en MultiPolygon
   */
  public static convertToMultiPolygon(shape: Polygon | MultiPolygon): MultiPolygon {
    if (shape.type === 'Polygon') {
      return multiPolygon([shape.coordinates]).geometry;
    }
    return shape;
  }

  /**
   * Convertit un MultiPolygon en Polygon
   */
  public static convertToPolygon(shape: Polygon | MultiPolygon): Polygon {
    if (shape.type === 'MultiPolygon') {
      return polygon(shape.coordinates[0]).geometry;
    }
    return shape;
  }

  /**
   * Normalise une chaîne de caractère pour enlever les caractères accentués
   */
  public static normalizeString(string: string): string {
    return string.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  public static valueIncludesTerm(value: string, term: string): boolean {
    return this.normalizeString(value.toLocaleLowerCase()).includes(
      this.normalizeString(term.toLocaleLowerCase()),
    );
  }

  public static buildHttpParams(filters: object): HttpParams {
    let params = new HttpParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params = params.set(key, String(value));
      }
    });

    return params;
  }

  public static async nextDomUpdate(): Promise<number> {
    return new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });
  }

  public static getDiff<T extends object>(original: T, updated: T): Partial<T> {
    const result: Partial<T> = {};
    for (const key of Object.keys(updated) as (keyof T)[]) {
      const originalVal = original[key];
      const updatedVal = updated[key];
      if (!isEqual(originalVal, updatedVal)) {
        if (
          typeof updatedVal === 'object' &&
          updatedVal !== null &&
          typeof originalVal === 'object' &&
          originalVal !== null &&
          !Array.isArray(updatedVal)
        ) {
          const nested = Tools.getDiff(originalVal as object, updatedVal as object);
          if (Object.keys(nested).length > 0) {
            (result as Record<string, unknown>)[key as string] = nested;
          }
        } else {
          (result as Record<string, unknown>)[key as string] = updatedVal;
        }
      }
    }
    return result;
  }

  /**
   * Trie une liste d'éléments par nom (insensible à la casse), puis par id
   */
  public static sortByName<T extends { nom: string; id: string }>(items: T[]): T[] {
    return orderBy(
      items,
      [
        (item) => (item.nom ? 0 : 1),
        (item) => (item.nom || '').toLowerCase(),
        (item) => item.id,
      ],
      ['asc', 'asc', 'asc'],
    );
  }

  public static roundToTwoDigits(number: number): number {
    return Math.round(number * 100) / 100;
  }

  /** Arrondi à 2 décimales, plafonné à 100 (évite 100,01 / 100,02 dus aux décimales). */
  public static roundPercentageTotal(number: number): number {
    return Math.min(100, this.roundToTwoDigits(number));
  }
}

export type ObjectValues<T> = T[keyof T];

/**
 * Parse une valeur en entier
 */
export function parseInteger(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return parseInt(value, 10);
  return null;
}

/**
 * Parse une valeur en décimal (supporte la virgule comme séparateur)
 */
export function parseDecimal(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const normalized = value.replace(',', '.');
    return parseFloat(normalized);
  }
  return null;
}

/**
 * Formate une date au format ISO (yyyy-MM-dd)
 */
export function formatDateWithoutTime(date: Date): string {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    .toISOString()
    .split('T')[0];
}

const SHORT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', SHORT_DATE_OPTIONS);

const SHORT_DATE_UTC_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  ...SHORT_DATE_OPTIONS,
  timeZone: 'UTC',
});

export const DATE_TIME_FORMAT = 'dd/MM/yyyy HH:mm';

/**
 * Formate une date ISO au format JJ/MM/AAAA. Renvoie `null` si la valeur est
 * absente ou non parsable, pour laisser l'appelant choisir son repli.
 * `timeZone: 'UTC'` pour une date civile sans heure (`YYYY-MM-DD`).
 */
export function formatShortDate(
  value: string | null | undefined,
  timeZone?: 'UTC',
): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const formatter = timeZone === 'UTC' ? SHORT_DATE_UTC_FORMATTER : SHORT_DATE_FORMATTER;
  return formatter.format(date);
}

const TIME_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Formate l'heure d'une date ISO au format HH:mm (ex. « 14:32 »), dans le fuseau du
 * navigateur. Renvoie `null` si la valeur est absente ou non parsable.
 */
export function formatTime(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : TIME_FORMATTER.format(date);
}

export function takeFirstNLabels(labels: string[], maxItems: number): string {
  return labels.slice(maxItems).join('<br />');
}

export const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export function getPreviousPeriod(ref = new Date()): { annee: number; mois: number } {
  const y = ref.getFullYear();
  const m = ref.getMonth() + 1;
  return m === 1 ? { annee: y - 1, mois: 12 } : { annee: y, mois: m - 1 };
}

export function formatPeriodLabel(annee: number, mois: number): string {
  return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(
    new Date(annee, mois - 1, 1),
  );
}
