export interface ErrorDetails {
  detail: {
    batiments: {
      batimentId: string;
      batimentNom: string;
      champsManquants: {
        code: string;
        libelle: string;
      }[];
    }[];
  };
}

export interface CheckSiteWarningData {
  details: ErrorDetails;
  ctaLabel: string;
}
