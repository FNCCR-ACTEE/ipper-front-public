import { NiveauHpe } from '@domains/batiment/batiment.model';
import type { SchemaPathTree } from '@angular/forms/signals';
import type { RowFormModel } from './site-table-edit-form.model';
import {
  siteTableEditRowSchema,
  SiteTableEditFormSchemaContext,
} from './site-table-edit-form.schema';
import { SiteTableEditRow } from './site-table-edit.model';

export const NO_OTHER_BATIMENT_NAMES: SiteTableEditFormSchemaContext = {
  otherBatimentNames: () => [],
};

export const siteTableEditRowTestSchema = (p: SchemaPathTree<RowFormModel>): void =>
  siteTableEditRowSchema(p, NO_OTHER_BATIMENT_NAMES);

export const buildEditRow = (
  id: string,
  overrides: Partial<SiteTableEditRow> = {},
): SiteTableEditRow => ({
  op: 'op-1',
  id,
  nom: id,
  commune: null,
  adresse: null,
  adresseManquante: false,
  notLocated: false,
  usage: null,
  niveauHpe: NiveauHpe.NonRenseigne,
  surface: 0,
  consommation: null,
  isExpanded: true,
  isSubRow: false,
  estChauffeRefroidi: null,
  surfaceChauffee: null,
  sirenProprietaire: null,
  raisonSocialeProprietaire: null,
  sirenOccupant: null,
  raisonSocialeOccupant: null,
  anneeConstruction: null,
  adresseSelection: null,
  adresseImportLabel: null,
  adresseCourante: null,
  ...overrides,
});
