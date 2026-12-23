import {
  ConsommationAnnualStatus,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import {
  LIVRAISON_ANNUAL_STATUS,
  LivraisonAnnualStatus,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import { ItemsResponse } from '@shared/types/api-response.types';
import { Month } from '@shared/types/temporal.types';
import { ObjectValues } from '@shared/tools/tools';

export const SITE_ENERGY_CLASS = {
  ELECTRICITE: 'electricite',
  GAZ_NATUREL: 'gaz_naturel',
  RCU_RFU: 'rcu_rfu',
  HORS_RESEAU: 'hors_reseau',
} as const;

export type SiteEnergyClass = ObjectValues<typeof SITE_ENERGY_CLASS>;

export interface ConsommationSiteMensuelle {
  annee: number;
  mois: number;
  quantite: number;
  statut?: ConsommationStatus;
  cout?: number;
  nombreLivraisons?: number;
}

/**
 * Vue annuelle d’un PDL. `moisManquants` et `moisEnConflit` concernent le réseau.
 * `nombreLivraisons` et `cout` concernent le hors-réseau.
 */
export interface ConsommationSiteAnnuelle {
  annee: number;
  quantite: number;
  statut: ConsommationAnnualStatus | LivraisonAnnualStatus;
  moisManquants?: Month[];
  moisEnConflit?: Month[];
  nombreLivraisons?: number;
  cout?: number;
}

export interface ConsommationSiteAnnuelleReseau extends ConsommationSiteAnnuelle {
  statut: ConsommationAnnualStatus;
  moisManquants: Month[];
  moisEnConflit: Month[];
}

export interface ConsommationSiteAnnuelleHorsReseau extends ConsommationSiteAnnuelle {
  statut: LivraisonAnnualStatus;
  nombreLivraisons: number;
}

const LIVRAISON_ANNUAL_STATUTS: readonly string[] = Object.values(
  LIVRAISON_ANNUAL_STATUS,
);

export function isConsommationSiteAnnuelleReseau(
  item: ConsommationSiteAnnuelle,
): item is ConsommationSiteAnnuelleReseau {
  return item.moisManquants != null && item.moisEnConflit != null;
}

export function isConsommationSiteAnnuelleHorsReseau(
  item: ConsommationSiteAnnuelle,
): item is ConsommationSiteAnnuelleHorsReseau {
  return item.nombreLivraisons != null && LIVRAISON_ANNUAL_STATUTS.includes(item.statut);
}

/** Point de livraison d’un site, quantités déjà proratisées par le taux d’affectation. */
export interface ConsommationSiteItem {
  pdlId: string;
  pdlIdentifier: string;
  energyClass: SiteEnergyClass;
  typeEnergie: string;
  unit: string;
  tauxAffectation: number;
  mensuelles: ConsommationSiteMensuelle[];
  annuelles: ConsommationSiteAnnuelle[];
}

export type ConsommationsSiteResponse = ItemsResponse<ConsommationSiteItem>;

export interface ConsommationEauSiteAnnee {
  annee: number;
  volume: number | null;
}

export interface ConsommationEauSiteItem {
  pdlId: string;
  pdlIdentifier: string;
  typeEnergie: string;
  unit: string;
  tauxAffectation: number;
  annees: ConsommationEauSiteAnnee[];
}

export type ConsommationsEauSiteResponse = ItemsResponse<ConsommationEauSiteItem>;
