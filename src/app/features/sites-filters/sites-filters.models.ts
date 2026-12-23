import { NiveauHpe } from '@domains/batiment/batiment.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { UsageOption } from '@shared/tools/usages.utils';
import { FilterCategoryType } from '@shared/types/filter-sort.types';

export const SITES_FILTER_LABELS = {
  ENERGY_TYPES: "Types d'énergie",
  USAGES: 'Usages',
  SURFACE: 'Surface plancher (m²)',
  CONSTRUCTION_YEAR: 'Année de construction',
  // Mêmes libellés que les anciennes colonnes du tableau : les vues enregistrées restent lisibles
  COMMUNES: 'Commune',
  NIVEAUX_HPE: 'Performance énergétique',
} as const;

export const CONSTRUCTION_PERIOD_OPTIONS = [
  { value: 'before_1948', label: 'Avant 1948' },
  { value: '1948_1970', label: '1948-1970' },
  { value: '1970_2000', label: '1970-2000' },
  { value: 'after_2000', label: 'Après 2000' },
] as const;

export type ConstructionPeriod = (typeof CONSTRUCTION_PERIOD_OPTIONS)[number]['value'];

export interface SitesFiltersState {
  energyTypes: string[];
  usages: string[];
  communes: string[];
  niveauxHpe: string[];
  surfaceMin: number | null;
  surfaceMax: number | null;
  constructionPeriod: ConstructionPeriod | null;
}

export const EMPTY_SITES_FILTERS: SitesFiltersState = {
  energyTypes: [],
  usages: [],
  communes: [],
  niveauxHpe: [],
  surfaceMin: null,
  surfaceMax: null,
  constructionPeriod: null,
};

/**
 * Modèle du signal form du panneau de filtres : identique à SitesFiltersState
 * mais surfaceMin/Max en string (contrainte DS : actee-input est FormValueControl<string>).
 */
export interface SitesFiltersFormModel {
  energyTypes: string[];
  usages: string[];
  communes: string[];
  niveauxHpe: string[];
  surfaceMin: string;
  surfaceMax: string;
  constructionPeriod: ConstructionPeriod | null;
}

export const EMPTY_SITES_FILTERS_FORM: SitesFiltersFormModel = {
  energyTypes: [],
  usages: [],
  communes: [],
  niveauxHpe: [],
  surfaceMin: '',
  surfaceMax: '',
  constructionPeriod: null,
};

/** Libellés des niveaux de performance énergétique proposés dans les filtres, dans cet ordre. */
export const NIVEAU_HPE_FILTER_OPTIONS: { value: NiveauHpe; label: string }[] = [
  { value: NiveauHpe.Atteint, label: 'Bâtiment performant' },
  { value: NiveauHpe.EnCours, label: 'Bâtiment non-performant - En cours' },
  { value: NiveauHpe.NonAtteint, label: 'Bâtiment non-performant' },
  { value: NiveauHpe.NonRenseigne, label: 'Non renseignée' },
];

/**
 * Colonne de tri « Surface » : son libellé est aussi la catégorie des conditions de
 * surface, ce qui garde lisibles les vues enregistrées.
 */
export const SITES_SURFACE_FILTER_COLUMN = {
  label: 'Surface',
  fieldKey: 'surface',
  type: FilterCategoryType.NUMBER,
};

/** Valeurs proposées par chaque filtre de la ligne de filtres. */
export interface SitesFiltersOptions {
  usageOptions: UsageOption[];
  energySelectOptions: {
    value: string;
    label: string;
    iconName: TypeEnergie['iconName'];
  }[];
  communeOptions: { value: string; label: string }[];
  niveauHpeOptions: typeof NIVEAU_HPE_FILTER_OPTIONS;
}
