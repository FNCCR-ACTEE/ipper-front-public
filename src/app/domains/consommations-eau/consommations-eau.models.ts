import { ItemsResponse } from '@shared/types/api-response.types';

export const WATER_UNIT = 'm3';

export interface ConsommationEauAnnee {
  annee: number;
  id: string | null;
  volume: number | null;
  saisieUserName: string | null;
  saisieAt: string | null;
}

export type ConsommationsEauResponse = ItemsResponse<ConsommationEauAnnee>;

export interface ConsommationEauSaisieLigne {
  annee: number;
  volume: number | null;
}

export interface ConsommationsEauSaisie {
  pdlId: string;
  annees: ConsommationEauSaisieLigne[];
}

export interface ConsommationEauCorrection {
  id: string;
  volume: number;
}

export interface ConsommationsEauSuppression {
  pdlId: string;
  annees: number[];
}

export interface ConsommationEauKpiAnnee {
  annee: number;
  quantite: number;
  unite: string;
  du: string;
  au: string;
}

export interface ConsommationEauKpiDerniereDonnee {
  annee: number;
  quantite: number;
  saisieUserName: string | null;
  saisieAt: string | null;
}

export interface ConsommationEauKpiRepartition {
  siteId: string;
  siteName: string | null;
  percentage: number;
  volume: number;
}

export interface ConsommationEauKpiResponse {
  anneeDerniereConsommation: ConsommationEauKpiAnnee | null;
  derniereDonnee: ConsommationEauKpiDerniereDonnee | null;
  repartitionParSite: ConsommationEauKpiRepartition[];
}
