import { Site } from '@domains/sites/sites.models';
import { Usage } from '@shared/tools/usages.utils';
import { BanId, BaseAdresse } from '@shared/types/adresse.types';

export type AdresseSelection =
  { source: 'suggeree'; valeur: BanId } | { source: 'manuelle'; valeur: string };

export interface IdentiteSiteFormModel {
  nom: string;
  adresse: AdresseSelection | null;
  usagePrincipal: Usage | null;
}

export interface AdresseFormFields {
  adressePrincipale: string | null;
  adresseManuelle: string | null;
}

export function adresseSelectionFromSite(
  site: Pick<Site, 'adressePrincipale' | 'adresseManuelle'>,
): AdresseSelection | null {
  const banId = site.adressePrincipale?.cleInteropBan;
  if (banId) {
    return { source: 'suggeree', valeur: banId };
  }
  const manuelle = site.adresseManuelle?.trim();
  if (manuelle) {
    return { source: 'manuelle', valeur: manuelle };
  }
  return null;
}

export function adresseFieldsFromSelection(
  adresse: AdresseSelection | null,
): AdresseFormFields {
  if (adresse?.source === 'suggeree') {
    return { adressePrincipale: adresse.valeur, adresseManuelle: null };
  }
  if (adresse?.source === 'manuelle') {
    return { adressePrincipale: null, adresseManuelle: adresse.valeur };
  }
  return { adressePrincipale: null, adresseManuelle: null };
}

export type AdresseSuggestionCourante = BaseAdresse & { cleInteropBan: BanId };
