import type { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import type { AdresseImport, AdressePrincipale } from '@domains/sites/sites.models';
import { Usage } from '@shared/tools/usages.utils';
import { BanId } from '@shared/types/adresse.types';
import { FeatureCollection, MultiPolygon } from 'geojson';

export interface BatimentFeatureCollection extends FeatureCollection<
  MultiPolygon,
  Batiment
> {
  id: string;
}

export interface BatimentListPerSite {
  id: string;
  batiments: Batiment[];
}

export interface BatimentZone {
  id?: string;
  occupantNom?: string;
  occupantSiren?: string;
  usage?: Usage;
  surfacesM2?: number;
}

export type Batiment = Omit<BatimentResponse, 'emprise'> & {
  /** Emprise (geometry) fournie par la feature quand on lit depuis une FeatureCollection */
  emprise?: MultiPolygon;
  sirenOccupant?: number;
  sirenProprietaire?: number;
  zones?: BatimentZone[];
};

export interface BatimentMapMarker {
  label: string;
  sublabel?: string | null;
}

export type BatimentMapProperties = Batiment & { marker?: BatimentMapMarker };

export const NiveauHpe = {
  NonRenseigne: 'non_renseigne',
  NonAtteint: 'non_atteint',
  EnCours: 'en_cours',
  Atteint: 'atteint',
} as const;

export type NiveauHpe = (typeof NiveauHpe)[keyof typeof NiveauHpe];

export interface BatimentHpeNonAtteint {
  niveauHpe: 'non_atteint' | 'non_renseigne';
}

export interface BatimentHpeEnCours {
  niveauHpe: 'en_cours';
  referenceAudit: string | null;
  dateRealisationAudit: string | null;
  dateEnvisageeAtteinteHpe: string | null;
}

export interface BatimentHpeAtteint {
  niveauHpe: 'atteint';
  dateAtteinteHpe: string | null;
}

export type BatimentHpeData =
  BatimentHpeNonAtteint | BatimentHpeEnCours | BatimentHpeAtteint;

export const NIVEAU_HPE_ORDER: NiveauHpe[] = [
  NiveauHpe.NonRenseigne,
  NiveauHpe.NonAtteint,
  NiveauHpe.EnCours,
  NiveauHpe.Atteint,
];

export function isNiveauHpe(value: unknown): value is NiveauHpe {
  return NIVEAU_HPE_ORDER.some((niveau) => niveau === value);
}

export const NIVEAU_HPE_LABELS: Record<NiveauHpe, string> = {
  [NiveauHpe.NonRenseigne]: 'performance énergétique non renseignée',
  [NiveauHpe.NonAtteint]: 'bâtiment non-performant',
  [NiveauHpe.EnCours]: 'bâtiment non-performant - démarche en cours',
  [NiveauHpe.Atteint]: 'bâtiment performant',
};

export interface BatimentResponse {
  adressePrincipale: AdressePrincipale;
  adresseManuelle: string | null;
  adresseImport: AdresseImport | null;
  anneeConstruction: number;
  estChauffeRefroidi: boolean;
  emprise: MultiPolygon;
  id: string;
  nom: string;
  occupantPrincipal: string;
  estOccupationTotale: boolean;
  sirenProprietaire: number;
  rnbs: { rnbId: string }[];
  siteId: string;
  surfacePlancher: number;
  surfaceChauffee: number;
  usagePrincipal: Usage;
  sirenOccupant?: number;
  raisonSocialeProprietaire: string | null;
  raisonSocialeOccupant: string | null;
  zones?: BatimentZone[];
  hpe?: BatimentHpeData;
}

export interface UpdateBatimentValues {
  id: string;
  nom?: string;
  usagePrincipal?: Usage | null;
  anneeConstruction?: number | null;
  proprietaire?: string;
  sirenProprietaire?: string | null;
  sirenOccupant?: string | null;
  estOccupationTotale?: boolean;
  surfacePlancher?: number;
  surfaceChauffee?: number | null;
  estChauffeRefroidi?: boolean;
  hpe?: BatimentHpeData;
  adressePrincipale?: BanId | null;
  adresseManuelle?: string | null;
}

export type UpdateBatimentPayload = Partial<UpdateBatimentValues> & { id: string };

export interface BatimentsResponse {
  total: number;
  items: BatimentResponse[];
}

export interface BatimentHpeFormModel {
  niveauHpe: NiveauHpe;
  niveauHpeEnCours: {
    referenceAudit: string;
    dateRealisationAudit: Date | null;
    dateEnvisageeAtteinteHpe: Date | null;
  };
  niveauHpeAtteint: {
    dateAtteinteHpe: Date | null;
  };
}

export const EMPTY_BATIMENT_HPE_FORM_MODEL: BatimentHpeFormModel = {
  niveauHpe: NiveauHpe.NonRenseigne,
  niveauHpeEnCours: {
    referenceAudit: '',
    dateRealisationAudit: null,
    dateEnvisageeAtteinteHpe: null,
  },
  niveauHpeAtteint: {
    dateAtteinteHpe: null,
  },
};

export interface BatimentFormModel extends BatimentHpeFormModel {
  id: string | '';
  nom: string | '';
  emprise: MultiPolygon;
  usagePrincipal: Usage | '';
  rnbs: string[];
  anneeConstruction: string | '';
  sirenProprietaire: string | '';
  sirenOccupant: string | '';
  estOccupationTotale: boolean;
  surfacePlancher: string | '';
  surfaceChauffee: string | '';
  estChauffeRefroidi: boolean;
  adressePrincipale: AdresseSelection | null;
}

export interface BatimentUpdatedPayload {
  siteId: string;
  batimentId: string;
}

export interface SiteWithBatimentsResponseItem {
  id: string;
  batiments?: Batiment[];
}

export interface SitesWithBatimentsResponse {
  total: number;
  items: SiteWithBatimentsResponseItem[];
}

export type BatimentListPerSiteMap = Record<string, BatimentListPerSite>;
