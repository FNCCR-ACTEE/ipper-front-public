import { NiveauHpe } from '@domains/batiment/batiment.model';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import { isValidSiren } from '@shared/tools/signal-validators';
import { Tools } from '@shared/tools/tools';
import type { Usage } from '@shared/tools/usages.utils';
import {
  isNumericRowFormField,
  isSirenRowFormField,
  RowFieldValue,
  RowFormField,
  RowFormModel,
} from './site-table-edit-form.model';
import { EditableField, SiteTableEditRow } from './site-table-edit.model';

function toNumberInputValue(value: number | null | undefined): string {
  return value ? `${value}` : '';
}

function toOptionalNumberInputValue(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : `${value}`;
}

const ROW_FIELD_VALUES: {
  [F in RowFormField]: (row: SiteTableEditRow) => RowFormModel[F];
} = {
  nom: (row) => row.nom,
  usagePrincipal: (row) => (row.usage || '') as Usage | '',
  estChauffeRefroidi: (row) => row.estChauffeRefroidi,
  surfacePlancher: (row) => toNumberInputValue(row.isSubRow ? row.surface : null),
  surfaceChauffee: (row) => toOptionalNumberInputValue(row.surfaceChauffee),
  niveauHpe: (row) => row.niveauHpe ?? NiveauHpe.NonRenseigne,
  anneeConstruction: (row) => toNumberInputValue(row.anneeConstruction),
  sirenProprietaire: (row) => row.sirenProprietaire ?? '',
  sirenOccupant: (row) => row.sirenOccupant ?? '',
  adresse: (row) => row.adresseSelection,
};

export const ROW_FORM_FIELDS = Object.keys(ROW_FIELD_VALUES) as readonly RowFormField[];

export function rowFieldValue<F extends RowFormField>(
  row: SiteTableEditRow,
  field: F,
): RowFormModel[F] {
  return ROW_FIELD_VALUES[field](row);
}

export function toRowFormModel(row: SiteTableEditRow): RowFormModel {
  return {
    id: row.id,
    kind: row.isSubRow ? 'batiment' : 'site',
    siteId: row.siteId ?? null,
    nom: rowFieldValue(row, 'nom'),
    usagePrincipal: rowFieldValue(row, 'usagePrincipal'),
    estChauffeRefroidi: rowFieldValue(row, 'estChauffeRefroidi'),
    surfacePlancher: rowFieldValue(row, 'surfacePlancher'),
    surfaceChauffee: rowFieldValue(row, 'surfaceChauffee'),
    niveauHpe: rowFieldValue(row, 'niveauHpe'),
    anneeConstruction: rowFieldValue(row, 'anneeConstruction'),
    sirenProprietaire: rowFieldValue(row, 'sirenProprietaire'),
    sirenOccupant: rowFieldValue(row, 'sirenOccupant'),
    adresse: rowFieldValue(row, 'adresse'),
  };
}

export function sameAdresseSelection(
  left: AdresseSelection | null,
  right: AdresseSelection | null,
): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  return left.source === right.source && left.valeur === right.valeur;
}

export function sameRowFieldValue(
  field: RowFormField,
  left: RowFieldValue,
  right: RowFieldValue,
): boolean {
  if (field !== 'adresse') return left === right;
  return sameAdresseSelection(
    left as AdresseSelection | null,
    right as AdresseSelection | null,
  );
}

export function normalizeCellValue(
  field: EditableField,
  value: RowFieldValue,
): RowFieldValue {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  if (isSirenRowFormField(field)) {
    return isValidSiren(trimmed) ? Tools.normalizeSiren(trimmed) : trimmed;
  }
  if (!isNumericRowFormField(field) || trimmed === '') {
    return trimmed;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? `${parsed}` : trimmed;
}

export function hydrateUntouched(
  previousRow: RowFormModel,
  previousSource: SiteTableEditRow | undefined,
  row: SiteTableEditRow,
): RowFormModel {
  let hydrated: RowFormModel | undefined;
  for (const field of ROW_FORM_FIELDS) {
    const value = rowFieldValue(row, field);
    const untouched =
      previousSource !== undefined &&
      sameRowFieldValue(field, previousRow[field], rowFieldValue(previousSource, field));
    if (untouched && previousRow[field] !== value) {
      hydrated = { ...(hydrated ?? previousRow), [field]: value };
    }
  }
  return hydrated ?? previousRow;
}
