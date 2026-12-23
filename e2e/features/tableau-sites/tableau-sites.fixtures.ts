import { batimentsFixture } from '../batiments/batiments.fixtures';

const OP_ILE_DE_FRANCE = '237500079';

// cleInteropBan réels du seed e2e (le backend les résout) : alpha/gamma à Malakoff,
// beta à Vincennes — Malakoff < Vincennes pour garder l'ordre du tri par commune A→Z.

// Chaque site utilise un bâtiment de base différent pour avoir des RNBs uniques.
// batiments[1] → DFTXKJ183BF6 · batiments[2] → FWMB8SW2VH4H · batiments[3] → P8YAWEJN7DS9
// adressePrincipale non surchargée : le bâtiment garde son adresse Vincennes existante,
// ce qui satisfait le champ obligatoire côté API.
function buildCompleteBuilding(
  batimentIndex: 1 | 2 | 3,
  usagePrincipal: string,
  surfacePlancher: number,
) {
  return {
    ...batimentsFixture.batiments[batimentIndex],
    usagePrincipal,
    surfacePlancher,
  };
}

// usagePrincipal: null → champ obligatoire manquant → déclenche "Données manquantes" sur le site.
function buildIncompleteBuilding(batimentIndex: 1 | 2 | 3, surfacePlancher: number) {
  return {
    ...batimentsFixture.batiments[batimentIndex],
    usagePrincipal: null,
    surfacePlancher,
    adressePrincipale: null,
  };
}

// Site A — MAIRIE · Malakoff · 150 m² · HPE atteint → sera marqué Vérifié (batiments[1])
export const siteAlphaPayload = {
  ...batimentsFixture,
  opId: OP_ILE_DE_FRANCE,
  nom: 'e2e-sites-alpha',
  usagePrincipal: 'mairie',
  adressePrincipale: '92046_5198_00073',
  batiments: [buildCompleteBuilding(1, 'mairie', 150)],
};

// Site B — ECOLE · Vincennes · 800 m² · HPE non atteint → Non vérifié (batiments[2])
export const siteBetaPayload = {
  ...batimentsFixture,
  opId: OP_ILE_DE_FRANCE,
  nom: 'e2e-sites-beta',
  usagePrincipal: 'ecole',
  adressePrincipale: '94080_8115_00082',
  batiments: [buildCompleteBuilding(2, 'ecole', 800)],
};

// Site C — MAIRIE · Malakoff · 300 m² · HPE non renseigné → Données manquantes (batiments[3])
export const siteGammaPayload = {
  ...batimentsFixture,
  opId: OP_ILE_DE_FRANCE,
  nom: 'e2e-sites-gamma',
  usagePrincipal: 'mairie',
  adressePrincipale: '92046_1455_00055',
  batiments: [buildIncompleteBuilding(3, 300)],
};
