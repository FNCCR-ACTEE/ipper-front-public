import { ConsommationSource } from '@domains/consommations-pdl/consommations-pdl-types';

export interface ConsommationConflitValeur {
  valeur: number | null;
  date: string | null;
}

export interface ConsommationConflitModalInput {
  periodeLabel: string;
  distributor: string;
  unit: string;
  manuelle: ConsommationConflitValeur;
  api: ConsommationConflitValeur;
}

export interface ConsommationConflitModalOutput {
  sourceRetenue: ConsommationSource;
}
