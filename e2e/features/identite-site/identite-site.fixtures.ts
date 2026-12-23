import { batimentsFixture } from '../batiments/batiments.fixtures';
import { CreationSiteValues } from '@features/sites/types';

export const IDENTITE_SITE_NOM = 'e2e-identite-site';
export const IDENTITE_SITE_VERIFIE_NOM = 'e2e-identite-verifie';
export const IDENTITE_SITE_EDITION_NOM = 'e2e-identite-edition';

/**
 * Site principal pour les tests d'identité.
 * Contient uniquement le Bâtiment 1 (usagePrincipal: null, surfacePlancher: 0, adressePrincipale: null)
 * pour que le site reste en statut "Données manquantes" et ne soit pas auto-vérifié.
 * Permet de tester la popin "informations manquantes" lors du passage à "Vérifié".
 */
export const identiteSiteFixture: CreationSiteValues = {
  ...batimentsFixture,
  nom: IDENTITE_SITE_NOM,
  batiments: [batimentsFixture.batiments[0]],
};

/**
 * Site avec tous les champs obligatoires renseignés, destiné à être vérifié en setup.
 * Utilise les bâtiments 2 et 3 (complets) avec des rnbs vides pour éviter les conflits.
 */
export const identiteSiteVerifieFixture: CreationSiteValues = {
  ...batimentsFixture,
  nom: IDENTITE_SITE_VERIFIE_NOM,
  batiments: [{ ...batimentsFixture.batiments[1] }, { ...batimentsFixture.batiments[2] }],
};

/**
 * Site dédié aux tests d'édition (lecture seule, mode édition, sauvegarde, annulation, validation).
 * Données complètes avec adresses valides (position non-null) pour que le PATCH de la fiche passe.
 * Utilise les bâtiments 3 et 4 pour éviter les conflits de RNB avec les autres sites.
 */
export const identiteSiteEditionFixture: CreationSiteValues = {
  ...batimentsFixture,
  nom: IDENTITE_SITE_EDITION_NOM,
  batiments: [{ ...batimentsFixture.batiments[2] }, { ...batimentsFixture.batiments[3] }],
};
