import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import { HPE_HEADER_TOOLTIP, SiteTableRow } from '@features/site-table/site-table.model';
import type { AdressePrincipale } from '@domains/sites/sites.models';

export type SiteTableMode = 'lecture' | 'edition';

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export type EditableField =
  | 'nom'
  | 'usagePrincipal'
  | 'surfacePlancher'
  | 'estChauffeRefroidi'
  | 'surfaceChauffee'
  | 'niveauHpe'
  | 'sirenProprietaire'
  | 'sirenOccupant'
  | 'anneeConstruction'
  | 'adresse';

export interface CellInfo {
  title: string;
  detail: string;
}

export interface CellKey {
  rowId: string;
  field: EditableField;
}

export const EDITABLE_FIELD_LABELS: Record<EditableField, string> = {
  nom: 'Nom',
  usagePrincipal: 'Usage',
  surfacePlancher: 'Surface',
  estChauffeRefroidi: 'Chauffé/refroidi',
  surfaceChauffee: 'Surface chauffée',
  niveauHpe: 'Niveau HPE',
  sirenProprietaire: 'SIREN propriétaire',
  sirenOccupant: 'SIREN occupant',
  anneeConstruction: 'Année de construction',
  adresse: 'Adresse',
};

export interface SiteTableEditRow extends SiteTableRow {
  estChauffeRefroidi: boolean | null;
  surfaceChauffee: number | null;
  sirenProprietaire: string | null;
  raisonSocialeProprietaire: string | null;
  sirenOccupant: string | null;
  raisonSocialeOccupant: string | null;
  anneeConstruction: number | null;
  adresseSelection: AdresseSelection | null;
  adresseImportLabel: string | null;
  adresseCourante: AdressePrincipale | null;
}

export const READONLY_TOOLTIPS = {
  commune: 'Liée au champ "Adresse"',
  surfaceSite: 'La surface du site est la somme des surfaces des bâtiments',
  niveauHpeSite:
    'Le niveau de performance énergétique du site est déterminé en fonction de celui renseigné sur les bâtiments',
  raisonSociale: 'La raison sociale dépend du SIREN indiqué',
  surfaceChauffee:
    'La surface chauffée ne peut être renseignée que si le bâtiment est chauffé ou refroidi',
} as const;

export type EditTableColumnId =
  | 'selection'
  | 'verified'
  | 'nom'
  | 'commune'
  | 'adresse'
  | 'usagePrincipal'
  | 'surfacePlancher'
  | 'estChauffeRefroidi'
  | 'surfaceChauffee'
  | 'niveauHpe'
  | 'sirenProprietaire'
  | 'raisonSocialeProprietaire'
  | 'sirenOccupant'
  | 'raisonSocialeOccupant'
  | 'anneeConstruction';

export interface EditTableColumn extends ActeeDataTableHeaderConfiguration {
  id: EditTableColumnId;
  label: string;
  labelHidden?: boolean;
  srSuffix?: string;
  sortKey?: string;
}

export const EDIT_TABLE_COLUMNS: EditTableColumn[] = [
  {
    id: 'selection',
    title: 'selection',
    width: 'var(--size-36)',
    label: 'Sélection des sites à supprimer',
    labelHidden: true,
  },
  {
    id: 'verified',
    title: 'verified',
    width: 'var(--size-40)',
    label: 'Statut de vérification',
    labelHidden: true,
  },
  {
    id: 'nom',
    title: 'nom',
    width: 'var(--size-320)',
    label: 'Nom de site',
    sortKey: 'Sites',
  },
  {
    id: 'commune',
    title: 'commune',
    width: 'var(--size-160)',
    label: 'Commune',
    sortKey: 'Commune',
    tooltip: READONLY_TOOLTIPS.commune,
  },
  {
    id: 'adresse',
    title: 'adresse',
    width: 'var(--size-288)',
    label: 'Adresse',
    sortKey: 'Adresse',
  },
  {
    id: 'usagePrincipal',
    title: 'usagePrincipal',
    width: 'var(--size-192)',
    label: EDITABLE_FIELD_LABELS.usagePrincipal,
    sortKey: 'Usage',
  },
  {
    id: 'surfacePlancher',
    title: 'surfacePlancher',
    width: 'var(--size-144)',
    label: EDITABLE_FIELD_LABELS.surfacePlancher,
    sortKey: 'Surface',
    tooltip: 'Surface de plancher',
  },
  {
    id: 'estChauffeRefroidi',
    title: 'estChauffeRefroidi',
    width: 'var(--size-144)',
    label: EDITABLE_FIELD_LABELS.estChauffeRefroidi,
  },
  {
    id: 'surfaceChauffee',
    title: 'surfaceChauffee',
    width: 'var(--size-144)',
    label: EDITABLE_FIELD_LABELS.surfaceChauffee,
  },
  {
    id: 'niveauHpe',
    title: 'niveauHpe',
    width: 'var(--size-192)',
    label: EDITABLE_FIELD_LABELS.niveauHpe,
    sortKey: 'Performance énergétique',
    tooltip: HPE_HEADER_TOOLTIP,
  },
  {
    id: 'sirenProprietaire',
    title: 'sirenProprietaire',
    width: 'var(--size-144)',
    label: EDITABLE_FIELD_LABELS.sirenProprietaire,
  },
  {
    id: 'raisonSocialeProprietaire',
    title: 'raisonSocialeProprietaire',
    width: 'var(--size-192)',
    label: 'Raison sociale',
    srSuffix: ' du propriétaire',
    tooltip: READONLY_TOOLTIPS.raisonSociale,
  },
  {
    id: 'sirenOccupant',
    title: 'sirenOccupant',
    width: 'var(--size-144)',
    label: EDITABLE_FIELD_LABELS.sirenOccupant,
  },
  {
    id: 'raisonSocialeOccupant',
    title: 'raisonSocialeOccupant',
    width: 'var(--size-192)',
    label: 'Raison sociale',
    srSuffix: " de l'occupant",
    tooltip: READONLY_TOOLTIPS.raisonSociale,
  },
  {
    id: 'anneeConstruction',
    title: 'anneeConstruction',
    width: 'var(--size-144)',
    label: EDITABLE_FIELD_LABELS.anneeConstruction,
  },
];
