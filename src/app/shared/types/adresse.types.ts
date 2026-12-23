export type BanId = string;

export interface BaseAdresse {
  numero: number;
  rep?: string | null;
  nomVoie: string;
  codePostal: string;
  codeInsee: string;
  nomCommune: string;
}
