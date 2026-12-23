import type {
  BatimentHpeData,
  BatimentResponse,
  NiveauHpe,
} from '@domains/batiment/batiment.model';
import { Usage } from '@shared/tools/usages.utils';
import { BanId, BaseAdresse } from '@shared/types/adresse.types';
import { MultiPolygon } from 'geojson';

export interface SiteResponse {
  total: number;
  items: Site[];
}

export interface CreationSiteValues {
  opId: string;
  nom: string;
  estVerifie: boolean;
  emprise?: MultiPolygon;
  usagePrincipal: Usage;
  adressePrincipale: BanId | null;
  adresseManuelle?: string | null;
  batiments: BatimentPayload[];
  parcelles: string[];
}

export interface UpdateSiteValues {
  id: string;
  estVerifie?: boolean;
  nom?: string;
  usagePrincipal?: Usage;
  adressePrincipale?: BanId | null;
  adresseManuelle?: string | null;
  parcelles?: string[];
  emprise?: MultiPolygon | null;
  /** Bâtiments du site : `id` présent pour un bâtiment existant, absent pour un nouveau. */
  batiments?: UpdateSiteBatimentPayload[];
}

export interface BatimentPayload {
  nom: string;
  emprise: MultiPolygon;
  usagePrincipal: Usage | null;
  rnbs: string[];
  anneeConstruction: number | null;
  sirenProprietaire: string | null;
  sirenOccupant: string | null;
  estOccupationTotale: boolean | null;
  surfacePlancher: number | null;
  estChauffeRefroidi: boolean | null;
  surfaceChauffee: number | null;
  adressePrincipale: BanId | null;
  adresseManuelle?: string | null;
  hpe: BatimentHpeData;
}

export type UpdateSiteBatimentPayload = BatimentPayload & { id?: string };

export interface AdresseImport {
  label: string | null;
  codePostal: string | null;
  nomCommune: string | null;
}

export interface Site {
  adressePrincipale: AdressePrincipale | null;
  adresseManuelle: string | null;
  estNonLocalise: boolean;
  adresseImport: AdresseImport | null;
  parcellesImport: string | null;
  emprise: MultiPolygon;
  estIncomplet: boolean;
  id: string;
  nom: string;
  opId: string;
  parcelles: { referenceCadastrale: string }[];
  pdls: { id: string; pdlIdentifier: string }[];
  surfaceTotale: number;
  estVerifie: boolean;
  usagePrincipal: Usage;
  surfacesManquantes: number;
  niveauHpe: NiveauHpe;
}

export interface AdressePrincipale extends BaseAdresse {
  cleInteropBan: BanId;
}

export interface SiteDetailedResponse extends Site {
  batiments: BatimentResponse[];
}

export const SITE_BATCH_DELETE_MAX = 200;

export type SiteBatchDeleteStatut = 'success' | 'failure';

export interface SiteBatchDeleteResult {
  siteId: string;
  statut: SiteBatchDeleteStatut;
  raison: string | null;
}

export interface SiteBatchDeleteResponse {
  total: number;
  sitesSupprimes: number;
  sitesEnEchec: number;
  resultats: SiteBatchDeleteResult[];
}
