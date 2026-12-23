/**
 * Sélecteurs HTML utilisés dans les tests E2E.
 * Tous les sélecteurs doivent être définis ici et réutilisés dans les steps.
 */

/** URLs et chemins */
export const url = {
  appPath: '/app/',
  root: '/',
} as const;

/** Titre de la page (document.title) */
export const pageTitle = {
  ipper: 'IPPER',
} as const;

/** Tutoriel débutant (modal de bienvenue) */
export const tutorial = {
  body: 'body',
  skipButtonText: 'Passer le tutoriel',
  nextButtonText: 'Suivant',
  doNotShowAgainCheckboxText: 'Ne plus afficher le tutoriel la prochaine fois',
  understoodButtonText: "J'ai compris",
} as const;

/** Popup cookies (tarteaucitron) */
export const cookies = {
  root: '#tarteaucitronAlertBig',
  /** aria-label du bouton "Tout accepter" */
  acceptAllButtonLabel: 'Cookies : Tout accepter',
  /** aria-label du bouton "Tout refuser" */
  denyAllButtonLabel: 'Cookies : Tout refuser',
  /** Panneau de gestion des services (ouvert via openPanel()) */
  panel: '#tarteaucitronServices',
} as const;

/** Page politique de cookies (/politique-cookies — route publique) */
export const cookiePolicyPage = {
  urlPath: '/politique-cookies',
  heading: 'Politique de cookies',
  openManagerButtonText: 'Gestion des cookies',
  eulerianOptoutButtonText: "Désactiver la mesure d'audience Eulerian",
  backToHomeButtonText: "Retour à l'accueil",
} as const;

/** Page d'accueil / dashboard - sélecteurs par data-testid / rôle/aria */
export const accueil = {
  pageRegion: "Page d'accueil",
  heading: 'Accueil',
  welcomeText: 'Bienvenue dans votre plateforme',
} as const;

/** Dashboard KPIs (ipper-dashboard-kpis) */
export const dashboardKpis = {
  container: 'ipper-dashboard-kpis', // TODO a11y: ajouter role="region" aria-label="Indicateurs clés" sur le template ipper-dashboard-kpis, puis remplacer par getByRole('region', { name: 'Indicateurs clés' })
  card: '[data-test="kpi-card"]', // TODO a11y: ajouter role="group" aria-label="<label du KPI>" sur chaque carte dans le template, puis remplacer par getByRole('group', { name: '<label du KPI>' })
  value: '[data-test="kpi-value"]', // TODO a11y: supprimer après ajout des rôles sur les cartes, utiliser toContainText() sur le group
  label: '[data-test="kpi-label"]', // TODO a11y: supprimer après ajout des rôles sur les cartes, le label sera dans l'aria-label du group
  titleSelector: '.kpis-title',
  titlePrefix: 'Votre inventaire pour',
} as const;

/** Dashboard CTAs "Gérez votre inventaire" (ipper-dashboard-ctas) */
export const dashboardCtas = {
  container: 'ipper-dashboard-ctas',
  siteCardTitle: 'Sites & bâtiments',
  pdlCardTitle: 'Points de livraison',
} as const;

/** Dashboard section "À faire" (ipper-dashboard-todo) */
export const dashboardTodo = {
  container: 'ipper-dashboard-todo',
  configurerFavorisButton: 'Configurez vos favoris',
} as const;

/** Panneau de sélection du périmètre de favoris (ipper-favorite-op-selection) */
export const favoriteOpSelection = {
  panelHeading: "Configurez votre périmètre de gestion d'inventaire",
} as const;

/** Menu de gauche (navigation principale) - sélecteurs par rôle/aria */
export const nav = {
  navigation: 'Navigation principale',
  linkSites: 'Aller aux Sites',
  linkPointsDeLivraison: 'Aller aux points de livraison',
  linkAccueil: "Aller à l'accueil",
} as const;

/** Page Sites (liste des sites) - sélecteurs par data-testid / rôle/aria */
export const sitesPage = {
  urlPath: '/sites',
  container: 'ipper-sites',
  pageRegion: 'Page des sites',
  heading: 'Sites',
  dataTable: 'Tableau des sites',
  tableBodyRows: 'Tableau des sites',
  /** Filtres du header (sélecteur `ipper-filter-select`) */
  filterSelect: 'ipper-filter-select',
  allSitesFilter: 'Tous mes sites',
  notLocatedSitesFilter: 'Sites non localisés',
  /** Recherche du header : bouton loupe puis champ */
  searchButton: 'Rechercher un site',
  searchField: 'Chercher un site, PDL, surface...',
  noResultHeading: 'Aucun site trouvé',
  /** Ligne de filtres (bouton « Filtrer » du header) */
  filterButton: 'Filtrer',
  filtersBar: 'Filtres des sites',
  closeFiltersBarButton: 'Masquer les filtres',
  clearFiltersButton: 'Tout effacer',
  surfaceFilter: 'Surface',
  /** Actions du header */
  editButton: 'Modifier',
  exitEditButton: 'Terminer',
  localiserSiteButton: (nom: string) => `Localiser le site ${nom}`,
} as const;

/** Page Points de livraison (PDL) - sélecteurs par data-testid / rôle/aria */
export const pdlPage = {
  urlPath: '/pdl',
  pageRegion: 'Page des points de livraison',
  heading: 'Points de livraison',
  dataTable: 'Tableau des points de livraison',
  tableBodyRows: 'Tableau des points de livraison',
  addPdlButton: 'Ajouter un PDL',
  searchButton: 'Rechercher un point de livraison',
  searchInput: 'Rechercher un PDL, un site ou une armoire',
  /** Titre de l'empty state (ipper-empty-state) quand l'OP n'a aucun PDL */
  emptyStateHeading: "Vous n'avez aucun point de livraison dans votre inventaire.",
} as const;

/** Page Éclairage public */
export const eclairagePublicPage = {
  urlPath: '/eclairage-public',
  heading: 'Éclairage public',
  graphTitle: 'Consommation (en kWh) et nombre de points lumineux depuis 2021',
  historiqueHeading: 'Historique de mes données',
  historiqueCardLabelPrefix: 'Historique éclairage public année',
  historiqueCardByYear: (year: string) => `Historique éclairage public année ${year}`,
  cardTitlePoints: 'Points lumineux',
  cardTitleConso: 'Consommation',
  pointsSectionLabel: 'Section points lumineux',
  pointsValueStatusLabel: 'Valeur points lumineux',
  consoSectionLabel: 'Section consommation',
  consoValueStatusLabel: 'Valeur consommation annuelle',
  editButton: 'Modifier',
  editModalTitle: 'Modifier des données',
  addModalTitle: 'Renseigner des données',
  editModalPointsGroup: 'Points lumineux',
  editModalConsoGroup: 'Consommation',
  pointsInputLabel: "Nombre d'unités",
  consoInputLabel: 'Consommation annuelle en KWh',
  validateButton: 'Valider',
  annulerButton: 'Annuler',
  renseignerButton: 'Renseigner des données',
  notificationSuccessPrefix: "Vos consommations d'éclairage public pour l'année",
} as const;

/** Page Véhicules (parcours proche d'Éclairage public : graphique + historique + modale) */
export const vehiculesPage = {
  urlPath: '/vehicules',
  heading: 'Véhicules',
  /** État par défaut : agrégat « tous » thermiques (store selectedEnergy = all). */
  graphTitle: 'Consommation (en L) et nombre de véhicules thermiques depuis 2021',
  historiqueHeading: 'Historique de mes données',
  historiqueCardLabelPrefix: 'Historique véhicules année',
  historiqueCardByYear: (year: string) => `Historique véhicules année ${year}`,

  /** Modales */
  addModalTitle: 'Renseigner des données',
  editModalTitle: 'Modifier des données',

  /** Sections énergie dans la modale d'ajout (energy= : 'essence','diesel','GNR','electrique') */
  addModalEssenceGroup: 'Essence',
  addModalDieselGroup: 'Diesel',
  addModalGNRGroup: 'GNR',
  addModalElectriqueGroup: 'Électrique',

  /** Sections énergie dans la modale d'édition (energy= : 'essence','diesel','gnr','electrique') */
  editModalEssenceGroup: 'Essence',
  editModalDieselGroup: 'Diesel',
  editModalGNRGroup: 'Gaz non routier',
  editModalElectriqueGroup: 'Électrique',

  /** Champs des formulaires énergie */
  nombreVehiculesFieldLabel: 'Nombre de véhicules',
  editModalEssenceNombreVehicules: 'Nombre de véhicules',
  donneeVehicules: (energy: string) => `Donnée pour tous vos véhicules ${energy}`,
  /** Champ consommation essence : libellé `actee-field-label` avec energy=essence. */
  editModalEssenceDonneeTousVehicules: 'Donnée pour tous vos véhicules essence',

  /** Sections énergie dans l'historique (aria-label = 'Énergie X') */
  essenceSectionLabel: 'Énergie Essence',
  dieselSectionLabel: 'Énergie Diesel',
  gnrSectionLabel: 'Énergie GNR',
  electriqueSectionLabel: 'Énergie Électrique',

  /** Status (aria-role) dans les cards historique */
  essenceVehiclesStatusLabel: 'Nombre de véhicules Essence',
  essenceConsoStatusLabel: 'Consommation Essence',

  /** Boutons */
  validateButton: 'Valider',
  annulerButton: 'Annuler',
  renseignerButton: 'Renseigner des données',

  /** Filtres graphique thermique */
  chartFilterTous: 'Tous',
  chartFilterEssence: 'Essence',
  chartFilterDiesel: 'Diesel',
  chartFilterGNR: 'GNR',

  /** Onglets Thermique / Électrique */
  thermiqueTab: 'Thermique',
  electriqueTab: 'Électrique',
} as const;

/** Parcours de création d'un site - sélecteurs par rôle/aria */
export const creationSite = {
  urlPath: '/creation-site',
  headingText: 'Ajouter un site',
  localisationInput: 'Localisation du site',
  siteNameInput: 'Nom du site',
  adresseVincennes: '28 Rue Mirabeau, 94300 Vincennes',
  siteAdressSelectId: 'siteAdress', // TODO a11y: le composant actee-select ne lie pas le label à l'input. Après fix dans la lib actee, remplacer par getByLabel('Adresse principale du site')
  siteUsageSelectId: 'siteUsage', // TODO a11y: le composant actee-select ne lie pas le label à l'input. Après fix dans la lib actee, remplacer par getByLabel('Usage principal du site')
  buttonSuivant: 'Suivant',
  batimentStep: (index: number) => `Bâtiment ${index + 1}`,
  batimentAdresseLabel: 'Adresse du bâtiment',
  batimentUsageLabel: 'Usage principal du bâtiment',
  batimentSurfacePlancherLabel: 'Surface plancher',
  batimentSurfacePlancherInput: 'Surface plancher du bâtiment',
  batimentSurfacePlancherValue: 115,
  batimentSurfaceChauffeeLabel: 'Surface chauffée',
  batimentSurfaceChauffeeValue: 100,
  /** Étape 0 : [création site]liste des parcelles sélectionnées */
  parcelleItem: '[data-test="parcelle"]',
  parcelleEmptyState: 'Aucune parcelle ajoutée',
  /** Étape 1 : [création site]identification du site */
  modifyParcellesButton: 'Modifier la sélection de parcelles',
  currentTunnelStep: '[aria-current="step"]',
  etape1StepLabel: 'Identité du site',
  /** Étape 2 : [création site]rationalisation des bâtiments */
  etape2StepLabel: 'Bâtiments et RNB',
  etape3StepLabel: 'Informations des bâtiments',
  etape4StepLabel: 'Récapitulatif',
  buildingWrapper: '[data-test="building-wrapper"]',
  buildingName: '[data-test="building-name"]',
  dissociatedList: '[data-test="dissociated-rnb"]',
  dissociatedEmptyState: 'Tous les RNB sont associés à des bâtiments',
  nouveauBatimentButton: 'Nouveau bâtiment',
  reinitialiserRepartitionButton: 'Réinitialiser la répartition',
  renameModalTitle: 'Modifier le nom du bâtiment',
  renameModalConfirmButton: 'Enregistrer', // exact: true requis — "Quitter sans enregistrer" contient "enregistrer" en sous-chaîne
  deleteModalTitle: 'Supprimer le bâtiment?',
  deleteModalConfirmButton: 'Supprimer le bâtiment',
  resetModalConfirmButton: 'Réinitialiser la répartition',
  validateRepartitionModalTitle: 'Erreur de configuration',
  validateRepartitionModalDismissButton: 'Bien compris',
  /** Étape 1 : parcelle */
  mapContainer: '[data-test="map-container"]',
  tupAddButton: 'Ajouter au site',
  tupSuccessMessage: 'Cette parcelle est ajoutée au site.',
  creerSiteButton: 'Créer le site',
  creationErrorDescription: 'La création du site a échoué. Veuillez réessayer.',
  successMessage: 'Site ajouté avec succès',
  continueToSiteButtonText: 'Continuer vers les sites', // actee-button-link rend un <button> natif — utiliser getByRole('button', { name: ... })
  /** Détails du site (selected-site) */
  siteDetailsRegion: "Fiche d'identité du site",
  siteDetailsAdresseLabel: 'Adresse principale du site',
  siteDetailsUsagePrincipalLabel: 'Usage principal du site',
  siteDetailsSurfacePlancherLabel: 'Surface totale plancher',
} as const;

/** Ligne de filtres de la page PDL (bouton « Filtrer » du header) */
export const pdlFilters = {
  filterButton: 'Filtrer',
  filtersBar: 'Filtres des points de livraison',
  /** Remise à zéro, dans la ligne de filtres et dans chaque panneau */
  clearAllButton: 'Tout effacer',
} as const;

/** Parcours de création d'un PDL */
export const creationPdl = {
  urlPath: '/creation-pdl',
  /** Étape 1 : type d'énergie */
  energyCardAriaLabel: (label: string) => `Sélectionnez ${label}`,
  /** Boutons tunnel */
  buttonSuivant: 'Suivant',
  buttonValider: 'Valider',
  /** Étape 2 : formulaire (compteur, champs facultatifs, identifiant interne) */
  identifiantPdl: "Saisissez l'identifiant de votre point de livraison",
  accordeonChampsFacultatifsTitle: 'Champs facultatifs', // TODO a11y: actee-accordeon utilise un <div tabindex="0"> sans role="button" ni aria-expanded. Fix requis dans la lib actee (utiliser <button> + aria-expanded). Après fix, utiliser getByRole('button', { name: 'Champs facultatifs' })
  // TODO a11y: actee-form-field ne lie pas le for du label avec l'id de l'input. Fix requis dans la lib actee (ajouter for/id). Après fix, revenir à 'Identifiant interne'
  identifiantInterneLabel:
    'Saisissez un identifiant pour mieux distinguer les PDL de votre organisme',
  /** Étape 3 : site */
  selectSiteTable: '[data-test="pdl-select-site-table"]', // TODO a11y: ajouter aria-label="Sélection du site de rattachement" sur le <table> dans le template, puis remplacer par getByLabel('Sélection du site de rattachement')
  /** Succès */
  continueToPdlLinkText: 'Retour au tableau des points de livraison',
  /** Détails et édition PDL */
  pdlDetailsTitle: 'Détails du PDL',
  pdlDetailsIdentifiantInterneLabel: 'Identifiant interne',
  pdlDetailsTypeCompteurLabel: 'Type de compteur',
  pdlDetailsCommunicantValue: 'Communicant',
  pdlEditModifierButton: 'Modifier',
  pdlEditValiderButton: 'Valider',
  // TODO a11y: ajouter aria-label="Identifiant du PDL" sur le h3.pdl-identifier dans pdl-details-data.component.html.
  // Après fix, remplacer par getByRole('heading', { name: identifier })
  pdlIdentifierSelector: '[data-test="pdl-identifier"]',
} as const;

/** Page identité du site - navigation vers bâtiment */
export const identiteSite = {
  urlPath: '/identite',
} as const;

/** Page identité du bâtiment - édition */
export const identiteBatiment = {
  urlPath: '/batiment/',
  /** Labels des sections (correspondant au texte des h2 via aria-labelledby) */
  surfaceSectionTitle: 'Surface',
  generalSectionTitle: 'Informations générales',
  /** Labels des champs */
  surfacePlancherLabel: 'Surface plancher',
  chauffeRefroidiLabel: 'Chauffé et/ou refroidi',
  nomLabel: 'Nom du bâtiment',
  anneeConstructionLabel: 'Année de construction',
  adresseLabel: 'Adresse du bâtiment',
  proprietaireLabel: 'Propriétaire du bâtiment',
  usagePrincipalLabel: 'Usage principal du bâtiment',
  occupantPrincipalLabel: 'Occupant principal',
  /** Usage modifié (valeur différente de celle par défaut "Administratif") */
  usageModifie: 'Mairie',
  /** Boutons */
  modifierButton: 'Modifier',
  sauvegarderButton: 'Sauvegarder',
  annulerButton: 'Annuler',
  /** Notifications */
  surfaceSuccessMessage: 'Les surfaces ont bien été mises à jour',
  generalSuccessMessage: (nom: string) => `Le bâtiment "${nom}" a bien été mis à jour`,
  /** Validation des champs */
  nomTropLong: 'a'.repeat(51),
  nomCaracteresInterdits: 'Batiment<invalide>',
} as const;

/** Statut de vérification d'une fiche site */
export const siteStatut = {
  /** Sous-chaîne du src img pour identifier le statut dans le tableau (actee-icon-status) */
  tableIconPending: 'data-status-pending',
  tableIconVerified: 'data-status-verified',
  tableIconMissing: 'data-status-missing',
  /** CSS selector des boutons du composant actee-status-switch */
  buttonBrouillon: '.status-switch-brouillon',
  buttonVerifie: '.status-switch-verified',
  /** CSS selector du bouton actif du status-switch */
  activeBrouillon: '.status-switch-brouillon.active',
  activeVerifie: '.status-switch-verified.active',
  /** Titre de la modale des champs obligatoires manquants */
  modalTitle: 'Des informations sont manquantes',
  /** Bouton de fermeture de la modale */
  modalCloseButton: 'Retour à la fiche site',
  /** Région "Fiche d'identité du site" (aria-labelledby) */
  ficheSiteRegion: "Fiche d'identité du site",
  /** Notification de succès après modification du site */
  modificationSuccessMessage: 'Les modifications du site ont bien été enregistrées.',
  /** Bouton de fermeture dans la top bar du drawer (actee-drawer-top-bar) */
  drawerCloseButton: 'Fermer',
} as const;

/** Édition de la fiche d'identité du site */
export const ficheSiteEdition = {
  /** Valeur de 51 caractères (dépasse la limite de 50) */
  nomTropLong: 'a'.repeat(51),
  /** Valeur contenant des caractères spéciaux interdits */
  nomCaracteresInterdits: 'Site<invalide>',
  /** Sélecteur de l'élément d'erreur de validation */
  errorMessage: 'actee-error-message',
} as const;

/** Liste des bâtiments sur la fiche identité d'un site */
export const batimentListIdentite = {
  /** CSS selector de la carte bâtiment cliquable */
  card: '.identite-batiment-card',
} as const;

/** Section HPE du bâtiment - modale et carte */
export const hpeBatiment = {
  sectionTitle: 'Performance énergétique',
  renseignerButton: 'Renseigner',
  modifierButton: 'Modifier',
  modalTitle: 'Performance énergétique',
  modalRadioGroup: 'Niveau de performance énergétique',
  validerButton: 'Valider',
  annulerButton: 'Annuler',
  successMessage: 'Le niveau de performance énergétique a bien été enregistré.',
  referenceAuditLabel: "Référence de l'audit",
  dateRealisationAuditLabel: "Date de réalisation de l'audit",
  dateEnvisageeLabel: "Date prévue d'amélioration de performance",
  dateAtteinteLabel: 'Date à laquelle le bâtiment a été performant',
  /** Texte affiché dans la carte quand le niveau HPE n'est pas renseigné */
  manquantText: 'Manquant',
  /** Classe CSS du div de contenu de la carte HPE (pour capturer l'état initial) */
  contentClass: '.fiche-identite-batiment-hpe__content',
  descriptions: {
    'bâtiment non-performant': 'Bâtiment non-performant.',
    'bâtiment non-performant - démarche en cours':
      'Bâtiment non-performant mais démarche en cours.',
    'bâtiment performant': 'Bâtiment performant.',
  } as Record<string, string>,
} as const;
