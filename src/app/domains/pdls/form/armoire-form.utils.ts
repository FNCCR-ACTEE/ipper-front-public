import {
  ArmoireEclairage,
  ArmoireEclairagePayload,
} from '@domains/pdls/models/armoire-eclairage.model';
import { ArmoireFormModel, EMPTY_ARMOIRE_FORM_MODEL } from './armoire-form.model';

export function toArmoireFormModel(armoire: ArmoireEclairage | null): ArmoireFormModel {
  if (!armoire) return EMPTY_ARMOIRE_FORM_MODEL;
  return {
    nom: armoire.nom ?? '',
    adresse: armoire.adressePrincipale,
  };
}

export function toArmoirePayload(
  armoire: ArmoireFormModel,
): ArmoireEclairagePayload | null {
  const nom = armoire.nom.trim() || null;
  const adressePrincipale = armoire.adresse?.cleInteropBan ?? null;
  if (nom === null && adressePrincipale === null) return null;
  return { nom, adressePrincipale };
}

export function isArmoireCleared(
  armoire: ArmoireEclairage | null,
  model: ArmoireFormModel,
): boolean {
  return armoire !== null && toArmoirePayload(model) === null;
}
