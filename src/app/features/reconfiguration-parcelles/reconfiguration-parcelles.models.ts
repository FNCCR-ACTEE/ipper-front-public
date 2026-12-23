import { Feature, MultiPolygon } from 'geojson';
import { Usage } from '@shared/tools/usages.utils';

export interface BatimentDeletionImpact {
  id: string;
  nom: string;
  pdlCount: number;
}

export interface ParcelleDeletionImpact {
  reference: string;
  batiments: BatimentDeletionImpact[];
  pdlCount: number;
}

export type ParcelleChangeStatus = 'conservee' | 'ajoutee' | 'supprimee';

export interface ParcelleChange {
  reference: string;
  status: ParcelleChangeStatus;
}

export interface RecapField<T> {
  initial: T;
  current: T;
  modified: boolean;
}

export interface SiteRecap {
  nom: RecapField<string>;
  adresse: RecapField<string>;
  usage: RecapField<Usage | ''>;
  parcelles: ParcelleChange[];
  parcellesCount: number;
  parcellesModified: boolean;
  isModified: boolean;
}

export type ParcelleShape = Feature<MultiPolygon, { parcelleId: string }>;

export interface ReconfigurationParcellesState {
  step: number;
  isLoaded: boolean;
  isSuccess: boolean;
  parcelleShapes: Record<string, ParcelleShape>;
}
