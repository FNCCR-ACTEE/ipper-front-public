export interface PdlCheckIdentifierResult {
  valid: boolean;
  checks: {
    existsInProvider: boolean;
    formatValid: boolean;
    unique: boolean;
  };
}

export interface PdlVerificationAdresseInstallation {
  escalierEtageAppartement: string | null;
  batiment: string | null;
  numeroEtNomVoie: string | null;
  lieuDit: string | null;
  codePostal: string | null;
  commune: string | null;
}

export interface PdlVerificationData {
  marqueModele: string | null;
  puissanceSouscrite: number | null;
  tarif: string | null;
  description: string | null;
  estCommunicant: boolean | null;
  adresseInstallation: PdlVerificationAdresseInstallation | null;
}

export interface PdlVerificationResult {
  exists: boolean;
  consentGiven: boolean;
  code: string | null;
  libelle: string | null;
  data?: PdlVerificationData;
}
