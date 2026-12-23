/**
 * Constantes d'attributs ARIA utilisés pour les sélecteurs E2E.
 * Ces valeurs doivent correspondre aux aria-label et role définis dans src/app.
 */
export const ariaLabels = {
  /** Navigation principale */
  nav: {
    role: 'navigation',
    ariaLabel: 'Navigation principale',
    linkAccueil: 'Aller à l\'accueil',
    linkSites: 'Aller aux Sites',
    linkPointsDeLivraison: 'Aller aux points de livraison',
  },
  /** Page accueil */
  accueil: {
    regionLabel: 'Page d\'accueil',
    headingLabel: 'Accueil',
    welcomeLabel: 'Bienvenue dans votre plateforme',
  },
  /** Page Sites */
  sites: {
    pageLabel: 'Page des sites',
    tableLabel: 'Tableau des sites',
    addButton: 'Ajouter',
  },
  /** Page PDL */
  pdl: {
    pageLabel: 'Page des points de livraison',
    tableLabel: 'Tableau des points de livraison',
    addButton: 'Ajouter un PDL',
    searchInput: 'Rechercher un PDL, un site ou une armoire',
  },
  /** Création site */
  creationSite: {
    pageLabel: 'Création d\'un site',
    localisationInput: 'Localisation du site',
    siteNameInput: 'Nom du site',
    adresseSelect: 'Adresse principale',
    usageSelect: 'Usage principal',
    batimentAdresseSelect: 'Adresse du bâtiment',
    batimentUsageSelect: 'Usage principal du bâtiment',
    batimentSurfaceInput: 'Surface plancher du bâtiment',
    buttonSuivant: 'Passer à l\'étape suivante',
    successMessage: 'Site ajouté avec succès',
    continueToSitesLink: 'Continuer vers les sites',
    batimentStepperStep: (index: number) => `Bâtiment ${index + 1}`,
    skipTutorialButton: 'Passer le tutoriel',
  },
  /** Détails site */
  siteDetails: {
    regionLabel: 'Détails du site',
    adresseLabel: 'Adresse du site',
    usageLabel: 'Usage principal',
    surfaceLabel: 'Surface plancher',
  },
  /** Création PDL */
  creationPdl: {
    energyCard: (label: string) => `Sélectionner ${label}`,
    identifiantInput: 'Identifiant interne du PDL',
    buttonSuivant: 'Passer à l\'étape suivante',
    buttonValider: 'Valider la création',
    compteurCommunicantOui: 'Compteur communiquant : Oui',
    accordeonChampsFacultatifs: 'Champs facultatifs',
    selectSiteTable: 'Sélection du site de rattachement',
    continueToPdlLink: 'Retour au tableau des points de livraison',
  },
  /** Détails et édition PDL */
  pdlDetails: {
    regionLabel: 'Détails du PDL',
    identifiantLabel: 'Identifiant interne',
    typeCompteurLabel: 'Type de compteur',
    buttonModifier: 'Modifier le PDL',
    buttonValider: 'Valider les modifications',
  },
} as const;
