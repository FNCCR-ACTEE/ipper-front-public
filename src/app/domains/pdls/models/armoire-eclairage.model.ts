import { AdresseBan } from '@domains/sites/site-creation.models';
import { BanId } from '@shared/types/adresse.types';

export const ARMOIRE_NOM_MAX_LENGTH = 255;

export interface ArmoireEclairageAdresse extends AdresseBan {
  nomLieuDit?: string | null;
}

export interface ArmoireEclairage {
  id: string;
  nom: string | null;
  adressePrincipale: ArmoireEclairageAdresse | null;
}

export interface ArmoireEclairagePayload {
  nom: string | null;
  adressePrincipale: BanId | null;
}

export interface ArmoireEclairageCreatePayload extends ArmoireEclairagePayload {
  pdlId: string;
}

export interface ArmoireEclairageUpdate {
  armoireId: string;
  payload: ArmoireEclairagePayload;
}
