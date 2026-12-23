import { AdresseBan } from '@domains/sites/site-creation.models';

export interface ArmoireFormModel {
  nom: string;
  adresse: AdresseBan | null;
}

export const EMPTY_ARMOIRE_FORM_MODEL: ArmoireFormModel = {
  nom: '',
  adresse: null,
};
