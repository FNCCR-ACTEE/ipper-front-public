import { parseOptionalInputNumber } from '@shared/tools/form.utils';
import { ConsommationsEauSaisie } from '../consommations-eau.models';
import {
  CONSOMMATION_EAU_FIRST_YEAR,
  ConsommationEauSaisieModel,
  ConsommationEauSaisieRow,
  ConsommationEauYearOption,
  FIRST_ENTRY_YEAR_COUNT,
} from './consommation-eau-saisie.model';

export function selectableYears(currentYear: number): number[] {
  const years: number[] = [];
  for (let year = currentYear; year >= CONSOMMATION_EAU_FIRST_YEAR; year--) {
    years.push(year);
  }
  return years;
}

export function volumeText(volume: string | number | null | undefined): string {
  return `${volume ?? ''}`.trim().replace(',', '.');
}

function emptyRow(annee: number | null): ConsommationEauSaisieRow {
  return { annee, volume: '' };
}

export function defaultYear(
  currentYear: number,
  enteredYears: readonly number[],
  takenYears: readonly (number | null)[],
): number | null {
  return (
    selectableYears(currentYear).find(
      (year) => !enteredYears.includes(year) && !takenYears.includes(year),
    ) ?? null
  );
}

export function buildSaisieModel(
  enteredYears: readonly number[],
  currentYear: number,
): ConsommationEauSaisieModel {
  if (enteredYears.length > 0) {
    return {
      firstEntry: false,
      rows: [emptyRow(defaultYear(currentYear, enteredYears, []))],
    };
  }
  return {
    firstEntry: true,
    rows: selectableYears(currentYear).slice(0, FIRST_ENTRY_YEAR_COUNT).map(emptyRow),
  };
}

function nextFirstEntryYear(rows: readonly ConsommationEauSaisieRow[]): number | null {
  const years = rows.flatMap(({ annee }) => (annee === null ? [] : [annee]));
  if (years.length === 0) {
    return null;
  }
  const next = Math.min(...years) - 1;
  return next >= CONSOMMATION_EAU_FIRST_YEAR ? next : null;
}

export function availableYearCount(
  enteredYears: readonly number[],
  currentYear: number,
): number {
  return selectableYears(currentYear).filter((year) => !enteredYears.includes(year))
    .length;
}

export function canAddRow(
  model: ConsommationEauSaisieModel,
  enteredYears: readonly number[],
  currentYear: number,
): boolean {
  if (model.firstEntry) {
    return nextFirstEntryYear(model.rows) !== null;
  }
  return model.rows.length < availableYearCount(enteredYears, currentYear);
}

export function addRow(
  model: ConsommationEauSaisieModel,
  enteredYears: readonly number[],
  currentYear: number,
): ConsommationEauSaisieModel {
  if (!canAddRow(model, enteredYears, currentYear)) {
    return model;
  }
  const annee = model.firstEntry
    ? nextFirstEntryYear(model.rows)
    : defaultYear(
        currentYear,
        enteredYears,
        model.rows.map((row) => row.annee),
      );
  return { ...model, rows: [...model.rows, emptyRow(annee)] };
}

export function canRemoveRow(model: ConsommationEauSaisieModel): boolean {
  return !model.firstEntry && model.rows.length > 1;
}

export function removeRow(
  model: ConsommationEauSaisieModel,
  index: number,
): ConsommationEauSaisieModel {
  if (!canRemoveRow(model)) {
    return model;
  }
  return { ...model, rows: model.rows.filter((_, rowIndex) => rowIndex !== index) };
}

export function buildYearOptions(
  currentYear: number,
  enteredYears: readonly number[],
  rows: readonly ConsommationEauSaisieRow[],
  rowIndex: number,
): ConsommationEauYearOption[] {
  const chosenElsewhere = rows
    .filter((_, index) => index !== rowIndex)
    .map(({ annee }) => annee);
  return selectableYears(currentYear).map((year) => {
    const alreadyEntered = enteredYears.includes(year);
    return {
      value: year,
      label: `${year}`,
      disabled: alreadyEntered || chosenElsewhere.includes(year),
      alreadyEntered,
    };
  });
}

export function hasFilledVolume(rows: readonly ConsommationEauSaisieRow[]): boolean {
  return rows.some(({ volume }) => volumeText(volume) !== '');
}

export function buildSaisiePayload(
  pdlId: string,
  model: ConsommationEauSaisieModel,
): ConsommationsEauSaisie {
  return {
    pdlId,
    annees: model.rows.flatMap(({ annee, volume }) =>
      annee === null
        ? []
        : [{ annee, volume: parseOptionalInputNumber(volumeText(volume)) }],
    ),
  };
}

export function savedYears(model: ConsommationEauSaisieModel): number[] {
  return model.rows
    .flatMap(({ annee, volume }) =>
      annee !== null && volumeText(volume) !== '' ? [annee] : [],
    )
    .sort((a, b) => a - b);
}
