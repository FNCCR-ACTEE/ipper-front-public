import { ObjectValues } from '@shared/tools/tools';
import { ItemsPaginatedResponse, ItemsResponse } from '@shared/types/api-response.types';

interface LivraisonBase {
  id: string;
  pdlId: string;
  dateLivraison: Date;
  quantiteLivree: number;
  unit: string;
  cout: number | null;
  stockAvantLivraison: number | null;
}

export interface LivraisonResponse extends LivraisonBase {
  createdAt: Date;
  updatedAt: Date;
}

export type LivraisonCreate = Omit<LivraisonBase, 'id' | 'dateLivraison'> & {
  dateLivraison: string;
};

export type LivraisonsPaginatedResponse = ItemsPaginatedResponse<LivraisonResponse>;
export type LivraisonsPaginated = LivraisonsPaginatedResponse;

export const LIVRAISON_ANNUAL_STATUS = {
  FILLED: 'renseignee',
  CURRENT_YEAR: 'annee_en_cours',
  NO_LIVRAISON: 'aucune_livraison',
} as const;

export type LivraisonAnnualStatus = ObjectValues<typeof LIVRAISON_ANNUAL_STATUS>;

export interface LivraisonAnnualResponse {
  annee: number;
  quantite: number;
  statut: LivraisonAnnualStatus;
  nombreLivraisons: number;
}

export type LivraisonsAnnualResponse = ItemsResponse<LivraisonAnnualResponse>;
