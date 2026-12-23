import { AdresseImport, AdressePrincipale } from '@domains/sites/sites.models';
import { BanId, BaseAdresse } from '@shared/types/adresse.types';
import { FeatureCollection, MultiPolygon, Point, Polygon } from 'geojson';

export const ADRESSE_SUGGESTION_TYPES = ['rattachee_rnb', 'proximite_parcelle'] as const;
export type AdresseSuggestionType = (typeof ADRESSE_SUGGESTION_TYPES)[number];

export const ADRESSE_SUGGESTIONS_LIMIT = 10;

export const BAN_SEARCH_LIMIT = 5;
export const BAN_SEARCH_MIN_LENGTH = 3;
export const BAN_SEARCH_DEBOUNCE_MS = 300;

export interface BanSearchProperties {
  id: BanId;
  label: string;
  housenumber?: string;
  street?: string;
  name: string;
  postcode: string;
  citycode: string;
  city: string;
  type: string;
}

export type BanSearchResponse = FeatureCollection<Point, BanSearchProperties>;

export interface AdresseSuggestionAdresse extends BaseAdresse {
  cleInteropBan: BanId;
  position?: Point | null;
}

export interface AdresseSuggestion {
  adresse: AdresseSuggestionAdresse;
  distanceM: number;
  rnbId?: string;
  type: string;
}

export interface AdresseSuggestionsResponse {
  items: AdresseSuggestion[];
  proximiteParcelleTotal: number;
  rattacheeRnbTotal: number;
  total: number;
}

export interface AdresseSuggestionOption {
  value: BanId;
  label: string;
  rue: string;
  commune: string;
  distanceLabel: string;
  type: AdresseSuggestionType;
  source?: 'import';
}

export interface RnbAdress {
  cleInteropBan: BanId;
  codeInsee: string;
  nomCommune: string;
  codePostal: string;
  nomVoie: string;
  numero: string;
  rep: string;
}

export interface RNB {
  rnbId: string;
  adresses: RnbAdress[];
  emprise: Polygon | MultiPolygon;
  position: Point;
}

export interface SiteAdresse {
  id: string;
  siteId: string;
  adresse: RnbAdress;
  batIds: string[];
  point: Point;
}

export interface AdresseFields {
  adressePrincipale: AdressePrincipale | null;
  adresseManuelle: string | null;
  adresseImport: AdresseImport | null;
}

export type AdresseSource = 'ban' | 'manuelle' | 'import';

export type AdresseResolue =
  | { source: 'ban'; adresse: AdressePrincipale }
  | { source: 'manuelle'; adresse: string }
  | { source: 'import'; adresse: AdresseImport };

export interface AdresseDisplay {
  texte: string;
  source: AdresseSource;
}

export interface ParcelleRnbsState {
  rnbsByParcelle: Record<string, RNB[]>;
  loadingParcelles: string[];
}
