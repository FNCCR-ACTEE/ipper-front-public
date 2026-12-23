import type { Batiment, BatimentListPerSite } from '@domains/batiment/batiment.model';
import { isNiveauHpe } from '@domains/batiment/batiment.model';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import {
  AdressesUtils,
  type AdresseSuggestionSource,
} from '@domains/adresses/adresses.utils';
import type { Site } from '@domains/sites/sites.models';
import {
  adresseFieldsFromSelection,
  adresseSelectionFromSite,
  AdresseSelection,
} from '@features/identite-site/models/identite-site-form.model';
import type { SiteTableRow } from '@features/site-table/site-table.model';
import { parseOptionalInputNumber } from '@shared/tools/form.utils';
import { Tools } from '@shared/tools/tools';
import { isNumericRowFormField, isSirenRowFormField } from './site-table-edit-form.model';
import type { CellKey, SiteTableEditRow } from './site-table-edit.model';

const EMPTY_BATIMENT_FIELDS = {
  estChauffeRefroidi: null,
  surfaceChauffee: null,
  sirenProprietaire: null,
  raisonSocialeProprietaire: null,
  sirenOccupant: null,
  raisonSocialeOccupant: null,
  anneeConstruction: null,
} satisfies Partial<SiteTableEditRow>;

const toSiren = (siren: number | undefined): string | null => (siren ? `${siren}` : null);

const EMPTY_ADRESSE_FIELDS = {
  adresseSelection: null,
  adresseImportLabel: null,
  adresseCourante: null,
} satisfies Pick<
  SiteTableEditRow,
  'adresseSelection' | 'adresseImportLabel' | 'adresseCourante'
>;

const editRowAdresse = (
  source:
    Pick<Site, 'adressePrincipale' | 'adresseManuelle' | 'adresseImport'> | undefined,
): Pick<
  SiteTableEditRow,
  'adresseSelection' | 'adresseImportLabel' | 'adresseCourante'
> => {
  if (!source) return EMPTY_ADRESSE_FIELDS;
  return {
    adresseSelection: adresseSelectionFromSite(source),
    adresseImportLabel:
      AdressesUtils.formatAdresseFromImport(source.adresseImport).trim() || null,
    adresseCourante: source.adressePrincipale,
  };
};

export const adresseSuggestionSource = (
  rowId: string | null,
  sitesById: Record<string, Pick<Site, 'parcelles'>>,
  batimentsById: Record<string, Pick<Batiment, 'rnbs'>>,
  batimentLists: BatimentListPerSite[],
): AdresseSuggestionSource => {
  if (!rowId) return { references: [], rnbIds: [] };
  const batiment = batimentsById[rowId];
  if (batiment) {
    return { references: [], rnbIds: batiment.rnbs.map((rnb) => rnb.rnbId) };
  }
  const siteBatiments = batimentLists.find((list) => list.id === rowId)?.batiments ?? [];
  return {
    references:
      sitesById[rowId]?.parcelles.map((parcelle) => parcelle.referenceCadastrale) ?? [],
    rnbIds: siteBatiments.flatMap((item) => item.rnbs?.map((rnb) => rnb.rnbId) ?? []),
  };
};

export const indexBatimentsById = (
  lists: BatimentListPerSite[],
): Record<string, Batiment> =>
  Object.fromEntries(
    lists.flatMap((list) => list.batiments.map((batiment) => [batiment.id, batiment])),
  );

export const buildEditRows = (
  rows: SiteTableRow[],
  batimentsById: Record<string, Batiment>,
  sitesById: Record<string, Site> = {},
): SiteTableEditRow[] =>
  rows.map((row) => {
    const batiment = row.isSubRow ? batimentsById[row.id] : undefined;
    const adresse = editRowAdresse(batiment ?? sitesById[row.id]);
    if (!batiment) {
      return { ...row, ...EMPTY_BATIMENT_FIELDS, ...adresse };
    }
    return {
      ...row,
      ...EMPTY_BATIMENT_FIELDS,
      ...adresse,
      estChauffeRefroidi: batiment.estChauffeRefroidi,
      surfaceChauffee: batiment.surfaceChauffee ?? null,
      sirenProprietaire: toSiren(batiment.sirenProprietaire),
      raisonSocialeProprietaire: batiment.raisonSocialeProprietaire,
      sirenOccupant: toSiren(batiment.sirenOccupant),
      raisonSocialeOccupant: batiment.raisonSocialeOccupant,
      anneeConstruction: batiment.anneeConstruction || null,
    };
  });

export const haveSameIds = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean =>
  a.size === b.size && [...a].every((id) => b.has(id));

export type CellPayload = { id: string } & Record<string, unknown>;

export const toCellPayload = ({ rowId, field }: CellKey, value: unknown): CellPayload => {
  if (field === 'estChauffeRefroidi' && value === false) {
    return { id: rowId, estChauffeRefroidi: false, surfaceChauffee: 0 };
  }
  if (isNumericRowFormField(field) && typeof value === 'string') {
    return { id: rowId, [field]: parseOptionalInputNumber(value) };
  }
  if (isSirenRowFormField(field) && typeof value === 'string') {
    return { id: rowId, [field]: Tools.normalizeSiren(value) || null };
  }
  if (field === 'niveauHpe' && isNiveauHpe(value)) {
    return { id: rowId, hpe: BatimentFormUtils.toHpeDataWithoutDetails(value) };
  }
  if (field === 'adresse') {
    return {
      id: rowId,
      ...adresseFieldsFromSelection(value as AdresseSelection | null),
    };
  }
  return { id: rowId, [field]: value };
};
