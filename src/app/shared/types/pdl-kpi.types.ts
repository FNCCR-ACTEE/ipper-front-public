export interface PdlKpiAnneeCourante {
  quantite: number;
  cout: number;
  unite: string;
  couverture: { du: string; au: string };
}

export interface PdlKpiDernierReleve {
  annee: number;
  mois: number;
  quantite: number;
  cout: number;
  libelle: string;
  unite: string;
  /** Date exacte, présente sur les livraisons. */
  dateLivraison?: string | null;
}

export interface PdlKpiResponse {
  anneeCourante: PdlKpiAnneeCourante | null;
  dernierReleve: PdlKpiDernierReleve | null;
}
