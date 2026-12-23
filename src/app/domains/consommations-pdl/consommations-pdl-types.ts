import { ItemsPaginatedResponse, ItemsResponse } from '@shared/types/api-response.types';
import { ObjectValues } from '@shared/tools/tools';
import { Month } from '@shared/types/temporal.types';

export const CONSOMMATION_STATUS = {
  PENDING: 'en_attente',
  CONFLICT: 'conflit',
  MANUAL: 'manuelle',
  MANUAL_CORRECTION: 'correction_manuelle',
  API: 'api',
} as const;
export type ConsommationStatus = ObjectValues<typeof CONSOMMATION_STATUS>;

export const CONSOMMATION_REASON = {
  METER_ERROR: 'erreur_compteur',
  FAULTY_METER: 'compteur_defaillant',
  REPLACED_METER: 'compteur_remplace',
  PHYSICAL_READING_GAP: 'ecart_releve_physique',
  HISTORY_INCONSISTENCY: 'incoherence_historique',
  MANUAL_ENTRY_SELECTED: 'saisie_manuelle_selectionnee',
  TELEMETRY_SELECTED: 'telereleve_selectionne',
  OTHER: 'autre',
} as const;
export type ConsommationReason = ObjectValues<typeof CONSOMMATION_REASON>;

export const CONSOMMATION_SOURCE = {
  MANUAL: 'manuelle',
  API: 'api',
} as const;
export type ConsommationSource = ObjectValues<typeof CONSOMMATION_SOURCE>;

export interface ConsommationConflict {
  valeurManuelle: number;
  valeurApi: number;
}

interface ConsommationBase {
  id: string;
  pdlId: string;
  annee: number;
  mois: number;
  consommation: number | null;
  cout: number | null;
}

export interface ConsommationResponse extends ConsommationBase {
  consommationApi: number | null;
  consommationFinale: number | null;
  apiUpdatedAt: string | null;

  motif: ConsommationReason | null;
  motifPrecision: string | null;

  saisieUserName: string | null;
  saisieAt: string | null;

  selectionUserName: string | null;
  selectionAt: string | null;

  statut: ConsommationStatus;
  conflit: ConsommationConflict | null;

  /**
   * Facteur d'énergie finale appliqué à la valeur saisie.
   * `1` : déjà en kWh d'énergie finale (ligne importée d'OPERAT).
   * Absent : pas de conversion. Unique pour le PDL.
   */
  facteurKwh?: number | null;

  /**
   * kWh d'énergie finale de la valeur retenue, arrondi à 2 décimales.
   * `null` sans facteur.
   */
  quantiteKwh?: number | null;

  createdAt: Date;
  updatedAt: Date;
}

export interface ConsommationCreate {
  pdlId: string;
  annee: number;
  mois: number;
  consommation: number;
  cout: number | null;
}

export interface ConsommationCorrection {
  consommation: number;
  sourceRetenue?: ConsommationSource;
  motif?: ConsommationReason;
  motifPrecision?: string;
}

export interface ConsommationResolution {
  sourceRetenue: ConsommationSource;
  motif: ConsommationReason;
}

export type ConsommationsPaginatedResponse = ItemsPaginatedResponse<ConsommationResponse>;
export type ConsommationsPaginated = ConsommationsPaginatedResponse;

export const CONSOMMATION_ANNUAL_STATUS = {
  FILLED: 'renseignee',
  CURRENT_YEAR: 'annee_en_cours',
  CONFLICT: 'conflit',
  MISSING_DATA: 'donnee_manquante',
} as const;

export type ConsommationAnnualStatus = ObjectValues<typeof CONSOMMATION_ANNUAL_STATUS>;

export interface ConsommationAnnualResponse {
  annee: number;
  quantite: number;
  statut: ConsommationAnnualStatus;
  moisManquants: Month[];
  moisEnConflit: Month[];
  /**
   * kWh d'énergie finale de l'année, même proratisation que `quantite`,
   * arrondi à 2 décimales. `null` sans facteur.
   */
  quantiteKwh?: number | null;
}

export type ConsommationsAnnualResponse = ItemsResponse<ConsommationAnnualResponse>;
