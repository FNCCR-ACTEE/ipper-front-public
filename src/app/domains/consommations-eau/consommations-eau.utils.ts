import { ApiBaseService } from '@core/services/api-base.service';
import {
  ConsommationEauAnnee,
  ConsommationEauSaisieLigne,
} from './consommations-eau.models';

export type ConsommationEauLineField = keyof ConsommationEauSaisieLigne;

export interface ConsommationEauLineError {
  index: number;
  field: ConsommationEauLineField;
  message: string;
}

interface ApiFieldError {
  loc?: readonly (string | number)[];
  msg?: string;
}

const LINE_FIELDS: readonly string[] = [
  'annee',
  'volume',
] satisfies ConsommationEauLineField[];

export function enteredYears(history: readonly ConsommationEauAnnee[]): number[] {
  return history.filter((annee) => annee.volume !== null).map(({ annee }) => annee);
}

export function isStaleHistoryError(error: unknown): boolean {
  return ApiBaseService.isHttpError(error, 409) || ApiBaseService.isHttpError(error, 422);
}

export function extractLineErrors(error: unknown): ConsommationEauLineError[] {
  if (!ApiBaseService.isHttpError<{ detail?: unknown }>(error, 422)) {
    return [];
  }
  const detail = error.error?.detail;
  if (!Array.isArray(detail)) {
    return [];
  }
  return detail.flatMap((item: ApiFieldError) => {
    const [, collection, index, field] = item.loc ?? [];
    if (
      collection !== 'annees' ||
      typeof index !== 'number' ||
      typeof field !== 'string' ||
      !LINE_FIELDS.includes(field)
    ) {
      return [];
    }
    return [
      {
        index,
        field: field as ConsommationEauLineField,
        message: item.msg ?? '',
      },
    ];
  });
}
