export interface PdlSelectSite {
  id: string;
  nom: string;
  commune: string | null;
  adresse: string | null | undefined;
  usagePrincipal: string | null;
  surfacePlancher: number;
  consommationFinaleMoyenne: number;
  pdlIdentifiers: string[];
}
