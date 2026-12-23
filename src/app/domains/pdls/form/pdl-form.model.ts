import { TypeRattachement } from '@domains/pdls/models/pdl-type-rattachement.model';
import { ArmoireFormModel, EMPTY_ARMOIRE_FORM_MODEL } from './armoire-form.model';

export interface BatimentFormDistribution {
  batimentName: string;
  batimentId: string;
  percentage: string;
}

export interface SiteFormDistribution {
  siteName: string;
  siteId: string;
  percentage: string;
  batiments: BatimentFormDistribution[];
}

export interface PdlFormDistribution {
  items: SiteFormDistribution[];
}

export interface PdlFormModel {
  typeEnergie: string;
  pdlIdentifier: string;
  estCommunicant: boolean;
  customIdentifier: string;
  unit: string | null;
  volumeDeStockage: string;
  marqueModele: string;
  dateMiseEnService: Date | null;
  position: string;
  description: string;
  descriptionEquipements: string;
  distributeurEau: string;
  contrat: {
    identifiant: string;
    fournisseur: string;
    dateDebut: Date | null;
    dateFin: Date | null;
    puissanceSouscrite: string;
    tarif: string;
    optionTarifaire: string;
    prestataireReseau: string;
    sousStationAssociee: string;
    consommationAnnuelleReference: string;
    profilConsommation: string;
  };
  distribution: PdlFormDistribution;
  typeRattachement: TypeRattachement | null;
  armoire: ArmoireFormModel;
}

export type PdlUpdateFormModel = Partial<PdlFormModel> & {
  contrat?: Partial<PdlFormModel['contrat']>;
};

export const FULL_SITE_PERCENTAGE = '100';

export const EMPTY_PDL_FORM_MODEL: PdlFormModel = {
  typeEnergie: '',
  pdlIdentifier: '',
  estCommunicant: true,
  customIdentifier: '',
  unit: '',
  volumeDeStockage: '',
  marqueModele: '',
  dateMiseEnService: null,
  position: '',
  description: '',
  descriptionEquipements: '',
  distributeurEau: '',
  contrat: {
    identifiant: '',
    fournisseur: '',
    dateDebut: null,
    dateFin: null,
    puissanceSouscrite: '',
    tarif: '',
    optionTarifaire: '',
    prestataireReseau: '',
    sousStationAssociee: '',
    consommationAnnuelleReference: '',
    profilConsommation: '',
  },
  distribution: {
    items: [],
  },
  typeRattachement: null,
  armoire: EMPTY_ARMOIRE_FORM_MODEL,
};
