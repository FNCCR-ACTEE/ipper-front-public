import type { ObjectValues } from '@shared/tools/tools';
import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import type { Distributor } from '@domains/consentements/consentements.models';
import type {
  ArmoireEclairage,
  ArmoireEclairagePayload,
} from './armoire-eclairage.model';
import type { TypeRattachement } from './pdl-type-rattachement.model';

export const MANDATE_TYPE = {
  NOT_APPLICABLE: 'not_applicable',
  PENDING: 'pending',
  TERMINATED: 'terminated',
  NOT_REQUESTED: 'not_requested',
  EXPIRED: 'expired',
} as const;

export type MandateType = ObjectValues<typeof MANDATE_TYPE>;

export interface BatimentsDistribution {
  batimentId: string;
  batimentName: string;
  percentage: number | null;
}

export interface SiteDistribution {
  siteId: string;
  siteName: string;
  percentage: number | null;
  batiments: BatimentsDistribution[];
}

export interface PdlDistribution {
  items: SiteDistribution[];
}

export interface PointDeLivraison {
  id: string;
  opId: string;
  typeEnergie: string;
  customIdentifier: string | null;
  lastDataUpdate: string | null;
  position: {
    coordinates: [number, number];
    type: string;
  } | null;
  description: string;
  contrat: {
    identifiant: string | null;
    fournisseur: string | null;
    dateDebut: string | null;
    dateFin: string | null;
    puissanceSouscrite: number | null;
    optionTarifaire: string | null;
    tarif: string | null;
    prestataireReseau: string | null;
    sousStationAssociee: string | null;
    consommationAnnuelleReference: number | null;
    profilConsommation: string | null;
  };
  distribution: PdlDistribution;
  unit: string;
  pdlIdentifier: string;
  marqueModele: string | null;
  dateMiseEnService: string | null;
  volumeDeStockage: number | null;
  estCommunicant: boolean;
  distributeur: Distributor | null;
  mandatStatus: MandateType;
  descriptionEquipements?: string | null;
  typeRattachement: TypeRattachement;
  armoire: ArmoireEclairage | null;
  distributeurEau?: string | null;
}

export type PdlPayload = Omit<PointDeLivraison, 'armoire' | 'contrat'> & {
  armoire: ArmoireEclairagePayload | null;
  contrat: PointDeLivraison['contrat'] | null;
};

export interface PdlResponse {
  items: PointDeLivraison[];
  total: number;
}

export interface FacteurConversionEnergie {
  typeEnergie: string;
  unit: string;
  facteur: number;
}

export interface FacteursConversionEnergieResponse {
  version: string;
  source: string;
  total: number;
  items: FacteurConversionEnergie[];
}

export interface PdlExportFilters {
  typeEnergie: string[];
  typeRattachement: TypeRattachement[];
  search: string;
}

export enum PdlDataStatus {
  OK = 'OK',
  MISSING_MANDATORY = 'MISSING_MANDATORY',
  MISSING_OPTIONAL = 'MISSING_OPTIONAL',
}

export interface PdlTableRow extends PointDeLivraison {
  siteNameList: string[];
  typeRattachementLabel: string;
  rattachementLabel: string;
  isRattachementMissing: boolean;
  pdlIdentifierStatus: PdlDataStatus;
  customIdentifierStatus: PdlDataStatus;
  energieLabel: string;
  iconTypeEnergieName?: IconEnergyName;
}
