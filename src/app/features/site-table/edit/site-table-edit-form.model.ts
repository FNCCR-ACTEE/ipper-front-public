import type { NiveauHpe } from '@domains/batiment/batiment.model';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import type { Usage } from '@shared/tools/usages.utils';
import { EditableField } from './site-table-edit.model';

export type RowKind = 'site' | 'batiment';

export type RowFormField = EditableField;

export type RowFieldValue = RowFormModel[RowFormField];

export const NUMERIC_ROW_FORM_FIELDS = [
  'surfacePlancher',
  'surfaceChauffee',
  'anneeConstruction',
] as const satisfies readonly RowFormField[];

export type NumericRowFormField = (typeof NUMERIC_ROW_FORM_FIELDS)[number];

export const SIREN_ROW_FORM_FIELDS = [
  'sirenProprietaire',
  'sirenOccupant',
] as const satisfies readonly RowFormField[];

export type SirenRowFormField = (typeof SIREN_ROW_FORM_FIELDS)[number];

export interface RowFormModel {
  id: string;
  kind: RowKind;
  siteId: string | null;
  nom: string;
  usagePrincipal: Usage | '';
  estChauffeRefroidi: boolean | null;
  surfacePlancher: string;
  surfaceChauffee: string;
  niveauHpe: NiveauHpe;
  anneeConstruction: string;
  sirenProprietaire: string;
  sirenOccupant: string;
  adresse: AdresseSelection | null;
}

export function isNumericRowFormField(
  field: EditableField,
): field is NumericRowFormField {
  return NUMERIC_ROW_FORM_FIELDS.some((numericField) => numericField === field);
}

export function isSirenRowFormField(field: EditableField): field is SirenRowFormField {
  return SIREN_ROW_FORM_FIELDS.some((sirenField) => sirenField === field);
}
