import { Site } from '@domains/sites/sites.models';
import { MultiPolygon } from 'geojson';

/**
 * JDD mocké pour les tests e2e de la fonctionnalité « site non-localisé ».
 *
 * Le mock additif de `mockedLocalisationSites` (e2e/support/fixtures.ts) injecte
 * ces sites dans toute réponse GET /api/v1/sites.
 *
 * À supprimer quand l'équipe back aura inséré les mêmes données (mêmes noms)
 * dans la base de tests e2e.
 *
 * Cas couverts (correspondent aux scénarios des critères d'acceptation) :
 *  - e2e-localisation-localise              : adresse BAN valide, pas de marqueur (contrôle négatif)
 *  - e2e-localisation-non-localise          : estNonLocalise=true, adresseImport renseigné
 *  - e2e-localisation-sans-adresse          : aucune adresse renseignée
 *  - e2e-localisation-adresse-manuelle      : adresseManuelle renseignée, pas d'adresse BAN
 *
 * Valeurs choisies pour ne pas tomber dans les filtres existants de
 * tableau-sites.feature (commune Lyon/Paris, usage Mairie/Ecole, statut Vérifié,
 * surface 200/400, HPE Atteint).
 */

const OP_ID = '237500079';

const EMPRISE: MultiPolygon = {
  type: 'MultiPolygon',
  coordinates: [
    [
      [
        [2.35, 48.85],
        [2.36, 48.85],
        [2.36, 48.86],
        [2.35, 48.86],
        [2.35, 48.85],
      ],
    ],
  ],
};

const COMMON: Pick<
  Site,
  'opId' | 'emprise' | 'parcelles' | 'pdls' | 'niveauHpe' | 'estVerifie'
> = {
  opId: OP_ID,
  emprise: EMPRISE,
  parcelles: [],
  pdls: [],
  niveauHpe: 'non_renseigne',
  estVerifie: false,
};

export const SITE_LOCALISE: Site = {
  ...COMMON,
  id: 'e2e-localisation-localise-id',
  nom: 'e2e-localisation-localise',
  estNonLocalise: false,
  estIncomplet: false,
  surfaceTotale: 1500,
  surfacesManquantes: 0,
  usagePrincipal: 'administratif',
  adresseManuelle: null,
  adresseImport: null,
  adressePrincipale: {
    numero: 10,
    rep: null,
    nomVoie: 'Rue Humbert Ricolfi',
    codePostal: '06300',
    codeInsee: '06088',
    nomCommune: 'Nice',
    cleInteropBan: '06088_3260_00010',
  },
};

export const SITE_NON_LOCALISE: Site = {
  ...COMMON,
  id: 'e2e-localisation-non-localise-id',
  nom: 'e2e-localisation-non-localise',
  estNonLocalise: true,
  estIncomplet: false,
  surfaceTotale: 1200,
  surfacesManquantes: 0,
  usagePrincipal: 'administratif',
  adresseManuelle: null,
  adresseImport: {
    label: '40 Rue de Fontenay',
    codePostal: '94300',
    nomCommune: 'Vincennes',
  },
  adressePrincipale: null,
};

export const SITE_SANS_ADRESSE: Site = {
  ...COMMON,
  id: 'e2e-localisation-sans-adresse-id',
  nom: 'e2e-localisation-sans-adresse',
  estNonLocalise: false,
  estIncomplet: true,
  surfaceTotale: 50,
  surfacesManquantes: 1,
  usagePrincipal: 'autres',
  adresseManuelle: null,
  adresseImport: null,
  adressePrincipale: null,
};

export const SITE_ADRESSE_MANUELLE: Site = {
  ...COMMON,
  id: 'e2e-localisation-adresse-manuelle-id',
  nom: 'e2e-localisation-adresse-manuelle',
  estNonLocalise: false,
  estIncomplet: false,
  surfaceTotale: 800,
  surfacesManquantes: 0,
  usagePrincipal: 'administratif',
  adresseManuelle: '12 Chemin des Vignes 06300 Nice',
  adresseImport: null,
  adressePrincipale: null,
};

export const MOCK_LOCALISATION_SITES: Site[] = [
  SITE_LOCALISE,
  SITE_NON_LOCALISE,
  SITE_SANS_ADRESSE,
  SITE_ADRESSE_MANUELLE,
];

export const MOCK_LOCALISATION_SITE_IDS = new Set(
  MOCK_LOCALISATION_SITES.map((s) => s.id),
);

export const SITE_LOCALISE_NOM = SITE_LOCALISE.nom;
export const SITE_NON_LOCALISE_NOM = SITE_NON_LOCALISE.nom;
export const SITE_SANS_ADRESSE_NOM = SITE_SANS_ADRESSE.nom;
export const SITE_ADRESSE_MANUELLE_NOM = SITE_ADRESSE_MANUELLE.nom;

export const SITE_NON_LOCALISE_ADRESSE_IMPORT_LABEL = `${SITE_NON_LOCALISE.adresseImport!.label} ${SITE_NON_LOCALISE.adresseImport!.codePostal} ${SITE_NON_LOCALISE.adresseImport!.nomCommune}`;
