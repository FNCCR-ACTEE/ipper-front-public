import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import { Usage } from '@shared/tools/usages.utils';
import { BanId, BaseAdresse } from '@shared/types/adresse.types';
import { Feature, MultiPolygon, Point } from 'geojson';

// --- Types issus du controller ---

export interface AdresseBan extends BaseAdresse {
  cleInteropBan: BanId;
  position: Point | null;
}

export const BUILDINGS_COLORS = [
  '#D0ED8B',
  '#A3A2C4',
  '#A4DAF6',
  '#C09B6F',
  '#C47DAA',
  '#EA8340',
  '#79BB79',
  '#FEA4B9',
  '#F8D05A',
  '#C5ABE4',
  '#D08216',
  '#0F996E',
  '#25221C4D',
  '#92E0DB',
  '#B7DBCC',
];

export interface AdressOption {
  value: string;
  label: string;
  commune: string;
}

// --- Types issus du service de géométries ---

export interface Parcelle {
  adresseBan: AdresseBan[];
  geom: MultiPolygon;
  id: string;
  referenceCadastrale: string;
}

export interface FeatureProperties {
  id: string;
  point?: Point;
}

export interface RNBFeatureProperties extends FeatureProperties {
  parcelleId: string;
}

export type RNBFeature = Feature<MultiPolygon, RNBFeatureProperties>;

export type LayerKey = string;

// --- Types issus du service de formulaire ---

export interface SiteFormModel {
  opId: string | '';
  nom: string | '';
  estVerifie: boolean;
  usagePrincipal: Usage | '';
  adressePrincipale: AdresseSelection | null;
  parcelles: string[];
  batiments: BatimentFormModel[];
}
