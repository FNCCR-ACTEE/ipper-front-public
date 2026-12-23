export interface UnknownOpMailtoData {
  raisonSociale: string;
  siren: string;
  siret: string;
  prenom: string;
  nom: string;
  email: string;
}

export type UnknownPrivateOpMailtoData = Omit<UnknownOpMailtoData, 'siret'>;
