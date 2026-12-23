import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import { UNIT_LABELS } from '@shared/tools/units.utils';

export const TARIF_OPTIONS: SelectOption[] = [
  { value: 'C1', label: 'C1' },
  { value: 'C2', label: 'C2' },
  { value: 'C3', label: 'C3' },
  { value: 'C4', label: 'C4' },
  { value: 'C5', label: 'C5' },
];

export const PROFIL_CONSOMMATION_OPTIONS: SelectOption[] = [
  { value: 'P011', label: 'P011' },
  { value: 'P012', label: 'P012' },
  { value: 'P013', label: 'P013' },
  { value: 'P014', label: 'P014' },
  { value: 'P015', label: 'P015' },
  { value: 'P016', label: 'P016' },
  { value: 'P017', label: 'P017' },
  { value: 'P018', label: 'P018' },
  { value: 'P019', label: 'P019' },
];

export const OPTION_TARIFAIRE_OPTIONS: SelectOption[] = [
  { value: 'T1', label: 'T1' },
  { value: 'T2', label: 'T2' },
  { value: 'T3', label: 'T3' },
  { value: 'T4', label: 'T4' },
  { value: 'TP', label: 'TP' },
];

export const UNITE_OPTIONS_DEFAULT: SelectOption[] = [
  { value: 'kwh', label: UNIT_LABELS['kwh'] },
  { value: 'm3', label: UNIT_LABELS['m3'] },
];

export const UNITE_OPTIONS_GAZ_RESEAU: SelectOption[] = [
  { value: 'kwh', label: UNIT_LABELS['kwh'] },
  { value: 'm3', label: UNIT_LABELS['m3'] },
];

export const UNITE_OPTIONS_GAZ_HORS_RESEAU: SelectOption[] = [
  { value: 'm3', label: UNIT_LABELS['m3'] },
  { value: 'kg', label: UNIT_LABELS['kg'] },
  { value: 'kwh', label: UNIT_LABELS['kwh'] },
];

export const UNITE_OPTIONS_BOIS: SelectOption[] = [
  { value: 'kg', label: UNIT_LABELS['kg'] },
  { value: 'kwh', label: UNIT_LABELS['kwh'] },
];

export const UNITE_OPTIONS_BOIS_BUCHES: SelectOption[] = [
  { value: 'stere', label: UNIT_LABELS['stere'] },
  { value: 'kwh', label: UNIT_LABELS['kwh'] },
];

export const UNITE_OPTIONS_FIOUL: SelectOption[] = [
  { value: 'litre', label: UNIT_LABELS['litre'] },
  { value: 'kwh', label: UNIT_LABELS['kwh'] },
];

type PdlSelectField =
  'unite' | 'segmentTarifaire' | 'profilConsommation' | 'optionTarifaire';

const UNITE_OPTIONS_BY_TYPE: Record<string, SelectOption[]> = {
  gaz_naturel: UNITE_OPTIONS_GAZ_RESEAU,
  gaz_naturel_liquefie: UNITE_OPTIONS_GAZ_HORS_RESEAU,
  propane: UNITE_OPTIONS_GAZ_HORS_RESEAU,
  butane: UNITE_OPTIONS_GAZ_HORS_RESEAU,
  plaquettes_industrie: UNITE_OPTIONS_BOIS,
  plaquettes_forestieres: UNITE_OPTIONS_BOIS,
  pellets: UNITE_OPTIONS_BOIS,
  bois_buches: UNITE_OPTIONS_BOIS_BUCHES,
  fioul_domestique: UNITE_OPTIONS_FIOUL,
};

/**
 * Retourne les options d'un champ select en fonction du type d'énergie.
 * Centralise la logique d'affichage des options variables par type d'énergie.
 */
export function getFieldOptionsForType(
  fieldName: PdlSelectField,
  typeCode: string,
): SelectOption[] {
  switch (fieldName) {
    case 'unite':
      return UNITE_OPTIONS_BY_TYPE[typeCode] ?? UNITE_OPTIONS_DEFAULT;
    case 'segmentTarifaire':
      return TARIF_OPTIONS;
    case 'profilConsommation':
      return typeCode === 'gaz_naturel' ? PROFIL_CONSOMMATION_OPTIONS : [];
    case 'optionTarifaire':
      return typeCode === 'gaz_naturel' ? OPTION_TARIFAIRE_OPTIONS : [];
    default:
      return [];
  }
}
