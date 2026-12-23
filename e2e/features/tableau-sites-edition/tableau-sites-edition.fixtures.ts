import { batimentsFixture } from '../batiments/batiments.fixtures';

const OP_ILE_DE_FRANCE = '237500079';

export const SITE_NOM = 'e2e-tableau-edition-site';
export const BATIMENT_NOM = 'e2e-tableau-edition-bat';
export const SECOND_BATIMENT_NOM = 'e2e-tableau-edition-second-bat';
export const SITE_COMPLET_NOM = 'e2e-tableau-verif-complet';
export const SITE_INCOMPLET_NOM = 'e2e-tableau-verif-incomplet';
export const SITE_A_SUPPRIMER_NOM = 'e2e-tableau-suppression-site';

export const siteEditionPayload = {
  ...batimentsFixture,
  opId: OP_ILE_DE_FRANCE,
  nom: SITE_NOM,
  usagePrincipal: 'mairie',
  adressePrincipale: '92046_5198_00073',
  batiments: [
    {
      ...batimentsFixture.batiments[1],
      nom: BATIMENT_NOM,
      usagePrincipal: 'mairie',
      surfacePlancher: 150,
    },
    {
      ...batimentsFixture.batiments[2],
      nom: SECOND_BATIMENT_NOM,
      usagePrincipal: 'mairie',
      surfacePlancher: 35,
      surfaceChauffee: 30,
      hpe: { niveauHpe: 'atteint', dateAtteinteHpe: null },
    },
  ],
};

const siteVerificationPayload = {
  ...batimentsFixture,
  opId: OP_ILE_DE_FRANCE,
  usagePrincipal: 'mairie',
  adressePrincipale: '92046_5198_00073',
};

export const siteCompletPayload = {
  ...siteVerificationPayload,
  nom: SITE_COMPLET_NOM,
  batiments: [batimentsFixture.batiments[3]],
};

export const siteIncompletPayload = {
  ...siteVerificationPayload,
  nom: SITE_INCOMPLET_NOM,
  batiments: [batimentsFixture.batiments[0]],
};

export const siteASupprimerPayload = {
  ...siteVerificationPayload,
  nom: SITE_A_SUPPRIMER_NOM,
  batiments: [batimentsFixture.batiments[3]],
};
