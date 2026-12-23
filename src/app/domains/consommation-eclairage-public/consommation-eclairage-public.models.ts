export interface ConsommationEclairagePublic {
  annee: number;
  createdAt: string;
  id: string;
  opId: string;
  updatedAt: string;
  nombrePointsLumineux: number;
  donneePointsLumineux: number;
}

export interface ConsommationEclairagePublicResponse {
  items: ConsommationEclairagePublic[];
  total: number;
}

export interface ConsommationAnnuelleValue {
  id?: string;
  annee: number;
  opId: string;
  nombrePointsLumineux: number;
  donneePointsLumineux: number;
}
