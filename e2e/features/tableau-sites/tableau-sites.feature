@features/site-table @features/site-table-not-located @features/site-header @features/sites-filters
@domains/sites @domains/view-filters
Feature: Tableau des sites

  # Jeu de données créé par le setup :
  #   e2e-sites-alpha — MAIRIE · Malakoff  · 150 m² · HPE atteint    · Vérifié
  #   e2e-sites-beta  — ECOLE  · Vincennes · 800 m² · HPE non atteint · Non vérifié
  #   e2e-sites-gamma — MAIRIE · Malakoff  · 300 m² · HPE non renseigné · Données manquantes

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Sites" avec l'OP "237500079"

  # ─── Recherche ───────────────────────────────────────────────────────────────

  Scenario: La recherche par nom filtre le tableau en temps réel    
    And je saisis "e2e-sites-alpha" dans le champ de recherche des sites
    Then le tableau des sites affiche exactement 1 résultat e2e

  Scenario: Une recherche sans résultat affiche un message dédié    
    And je saisis "ZZZZZZZZZZZZZZ" dans le champ de recherche des sites
    Then le message "Aucun site trouvé" est affiché dans la page sites

  Scenario: Vider la recherche restaure la liste complète    
    And je saisis "ZZZZZZZZZZZZZZ" dans le champ de recherche des sites
    And je vide le champ de recherche des sites
    Then tous les sites e2e sont affichés dans le tableau

  # ─── Drawer de détails ───────────────────────────────────────────────────────

  Scenario: Cliquer sur un site ouvre la fiche d'identité    
    And je clique sur le site "e2e-sites-alpha"
    Then le drawer de détails du site est affiché

  Scenario: Fermer la fiche revient à la liste des sites    
    And je clique sur le site "e2e-sites-alpha"
    Then le drawer de détails du site est affiché
    When je ferme le drawer du site
    Then le drawer de détails du site n'est plus affiché

  # ─── Ligne de filtres ────────────────────────────────────────────────────────
  # ET entre les filtres, OU entre les valeurs cochées d'un même filtre.

  Scenario: La ligne de filtres se masque sans perdre les filtres actifs
    When j'affiche la ligne de filtres des sites
    And je coche "Mairie" dans le filtre "Usage" des sites
    And je ferme la ligne de filtres des sites
    Then la ligne de filtres des sites n'est pas affichée
    And le bouton Filtrer des sites est actif
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites
    When j'affiche la ligne de filtres des sites
    And je masque la ligne de filtres des sites avec « Filtrer »
    Then la ligne de filtres des sites n'est pas affichée
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites
    When j'affiche la ligne de filtres des sites
    Then le filtre "Usage" des sites indique 1 valeur cochée

  Scenario: Filtrer par commune n'affiche que les sites de cette commune
    When j'affiche la ligne de filtres des sites
    And je coche "Malakoff (92240)" dans le filtre "Commune" des sites
    Then le site "e2e-sites-alpha" est affiché dans le tableau des sites
    And le site "e2e-sites-gamma" est affiché dans le tableau des sites
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites

  Scenario: Filtrer par usage n'affiche que les sites de cet usage
    When j'affiche la ligne de filtres des sites
    And je coche "Mairie" dans le filtre "Usage" des sites
    Then le site "e2e-sites-alpha" est affiché dans le tableau des sites
    And le site "e2e-sites-gamma" est affiché dans le tableau des sites
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites

  Scenario: Filtrer par performance énergétique n'affiche que les sites correspondants
    When j'affiche la ligne de filtres des sites
    And je coche "Bâtiment performant" dans le filtre "Performance énergétique" des sites
    Then le site "e2e-sites-alpha" est affiché dans le tableau des sites
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites
    And le site "e2e-sites-gamma" n'est pas affiché dans le tableau des sites

  Scenario: Filtrer par surface minimale exclut les sites en dessous du seuil
    When j'affiche la ligne de filtres des sites
    And je saisis "400" comme surface minimale dans les filtres
    Then le site "e2e-sites-beta" est affiché dans le tableau des sites
    And le site "e2e-sites-alpha" n'est pas affiché dans le tableau des sites
    And le site "e2e-sites-gamma" n'est pas affiché dans le tableau des sites

  Scenario: Filtrer par surface maximale exclut les sites au-dessus du seuil
    When j'affiche la ligne de filtres des sites
    And je saisis "200" comme surface maximale dans les filtres
    Then le site "e2e-sites-alpha" est affiché dans le tableau des sites
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites
    And le site "e2e-sites-gamma" n'est pas affiché dans le tableau des sites

  Scenario: Combiner deux filtres ne garde que les sites qui remplissent les deux conditions
    When j'affiche la ligne de filtres des sites
    And je coche "Mairie" dans le filtre "Usage" des sites
    And je coche "Bâtiment performant" dans le filtre "Performance énergétique" des sites
    Then le site "e2e-sites-alpha" est affiché dans le tableau des sites
    And le site "e2e-sites-gamma" n'est pas affiché dans le tableau des sites
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites

  Scenario: Cocher plusieurs valeurs d'un même filtre élargit les résultats
    When j'affiche la ligne de filtres des sites
    And je coche "Malakoff (92240)" dans le filtre "Commune" des sites
    And je coche "Vincennes (94300)" dans le filtre "Commune" des sites
    Then le filtre "Commune" des sites indique 2 valeurs cochées
    And tous les sites e2e sont affichés dans le tableau

  Scenario: Le nombre de résultats se met à jour à chaque coche
    When je saisis "e2e-sites-" dans le champ de recherche des sites
    And j'affiche la ligne de filtres des sites
    Then la ligne de filtres des sites affiche 3 résultats
    When je coche "Mairie" dans le filtre "Usage" des sites
    Then la ligne de filtres des sites affiche 2 résultats
    When je coche "Écoles (maternelle / primaire)" dans le filtre "Usage" des sites
    Then la ligne de filtres des sites affiche 3 résultats

  Scenario: « Tout effacer » remet le tableau sans filtre
    When j'affiche la ligne de filtres des sites
    And je coche "Mairie" dans le filtre "Usage" des sites
    And j'efface tous les filtres des sites
    Then tous les sites e2e sont affichés dans le tableau
    And le bouton Filtrer des sites n'est pas actif

  Scenario: Les filtres sont conservés en passant du tableau à la carte et inversement
    When j'affiche la ligne de filtres des sites
    And je coche "Mairie" dans le filtre "Usage" des sites
    And je sélectionne l'onglet "Vue carte" de la page Sites
    Then la ligne de filtres des sites est affichée
    And le filtre "Usage" des sites indique 1 valeur cochée
    When je sélectionne l'onglet "Vue tableau" de la page Sites
    Then le site "e2e-sites-alpha" est affiché dans le tableau des sites
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites

  # Tri : la fenêtre « Trier » n'est pas reportée dans le header de la page Sites
  # (IS-2203). Scénarios en @fixme d'ici là.

  # ─── Tri ─────────────────────────────────────────────────────────────────────

  @fixme
  Scenario: Trier par nom A→Z place les sites dans l'ordre alphabétique    
    And j'ouvre le panneau de tri des sites
    And je trie par "Sites" en ordre croissant
    And je valide le tri des sites
    Then le site "e2e-sites-alpha" apparaît avant "e2e-sites-beta" dans le tableau
    And le site "e2e-sites-beta" apparaît avant "e2e-sites-gamma" dans le tableau
    And le bouton de tri des sites affiche un badge actif

  @fixme
  Scenario: Trier par nom Z→A inverse l'ordre alphabétique    
    And j'ouvre le panneau de tri des sites
    And je trie par "Sites" en ordre décroissant
    And je valide le tri des sites
    Then le site "e2e-sites-gamma" apparaît avant "e2e-sites-beta" dans le tableau
    And le site "e2e-sites-beta" apparaît avant "e2e-sites-alpha" dans le tableau

  @fixme
  Scenario: Trier par commune A→Z regroupe les sites de Malakoff avant Vincennes
    And j'ouvre le panneau de tri des sites
    And je trie par "Commune" en ordre croissant
    And je valide le tri des sites
    Then le site "e2e-sites-alpha" apparaît avant "e2e-sites-beta" dans le tableau
    And le site "e2e-sites-gamma" apparaît avant "e2e-sites-beta" dans le tableau

  @fixme
  Scenario: Trier par surface croissante place le plus petit site en premier    
    And j'ouvre le panneau de tri des sites
    And je trie par "Surface" en ordre croissant
    And je valide le tri des sites
    Then le site "e2e-sites-alpha" apparaît avant "e2e-sites-gamma" dans le tableau
    And le site "e2e-sites-gamma" apparaît avant "e2e-sites-beta" dans le tableau

  @fixme
  Scenario: Trier par surface décroissante place le plus grand site en premier    
    And j'ouvre le panneau de tri des sites
    And je trie par "Surface" en ordre décroissant
    And je valide le tri des sites
    Then le site "e2e-sites-beta" apparaît avant "e2e-sites-gamma" dans le tableau
    And le site "e2e-sites-gamma" apparaît avant "e2e-sites-alpha" dans le tableau

  @fixme
  Scenario: Réinitialiser le tri supprime le badge actif    
    And j'ouvre le panneau de tri des sites
    And je trie par "Surface" en ordre croissant
    And je valide le tri des sites
    And j'ouvre le panneau de tri des sites
    And je réinitialise le tri des sites
    Then le bouton de tri des sites n'affiche pas de badge

  @fixme
  Scenario: Combiner un filtre et un tri cumule les deux critères
    When j'affiche la ligne de filtres des sites
    And je coche "Malakoff (92240)" dans le filtre "Commune" des sites
    And j'ouvre le panneau de tri des sites
    And je trie par "Surface" en ordre décroissant
    And je valide le tri des sites
    Then le site "e2e-sites-gamma" apparaît avant "e2e-sites-alpha" dans le tableau
    And le site "e2e-sites-beta" n'est pas affiché dans le tableau des sites
    And le bouton Filtrer des sites est actif
    And le bouton de tri des sites affiche un badge actif

  # ─── Mode Lecture / Édition ──────────────────────────────────────────────────

  Scenario: Le tableau s'ouvre en mode Lecture avec le bouton "Modifier" actif
    Then le mode "Lecture" du tableau des sites est sélectionné
    And le bouton "Modifier" du tableau des sites est actif

  Scenario: Passer en Édition masque l'export et "Ajouter"
    When je passe le tableau des sites en mode "Édition"
    Then le mode "Édition" du tableau des sites est sélectionné
    And le bouton "Exporter le tableau des sites" n'est pas affiché
    And le bouton "Ajouter" n'est pas affiché
    When je passe le tableau des sites en mode "Lecture"
    Then le bouton "Exporter le tableau des sites" est affiché
    And le bouton "Ajouter" est affiché

  Scenario: Le mode Édition affiche le bandeau et l'indicateur de sauvegarde
    When je passe le tableau des sites en mode "Édition"
    Then le bandeau du mode Édition est affiché
    And l'indicateur de sauvegarde affiche "Aucun changement enregistré."

  Scenario: Le bandeau réapparaît à chaque entrée en mode Édition
    When je passe le tableau des sites en mode "Édition"
    And je passe le tableau des sites en mode "Lecture"
    Then le bandeau du mode Édition n'est pas affiché
    When je passe le tableau des sites en mode "Édition"
    Then le bandeau du mode Édition est affiché

  Scenario: En mode Édition les bâtiments sont dépliés et les colonnes SIREN / Année sont affichées
    When je saisis "e2e-sites-alpha" dans le champ de recherche des sites
    And je passe le tableau des sites en mode "Édition"
    Then le tableau des sites en mode Édition affiche les colonnes "SIREN propriétaire", "SIREN occupant" et "Année de construction"
    And le site "e2e-sites-alpha" est déplié avec 1 bâtiment dans le tableau des sites en mode Édition

  Scenario: Le nombre de résultats compte les sites en mode Édition
    When je saisis "e2e-sites-alpha" dans le champ de recherche des sites
    And je passe le tableau des sites en mode "Édition"
    Then le nombre de résultats du tableau des sites est 1

  Scenario: La recherche reste active en mode Édition
    When je passe le tableau des sites en mode "Édition"
    And je saisis "e2e-sites-alpha" dans le champ de recherche des sites
    Then le nombre de résultats du tableau des sites est 1
    And le site "e2e-sites-alpha" est déplié avec 1 bâtiment dans le tableau des sites en mode Édition

  Scenario: Quitter le tableau pour la Carte repasse en Lecture
    When je passe le tableau des sites en mode "Édition"
    And je sélectionne l'onglet "Vue carte" de la page Sites
    And je sélectionne l'onglet "Vue tableau" de la page Sites
    Then le mode "Lecture" du tableau des sites est sélectionné

  @localisation-mock
  Scenario: Le filtre "Sites non localisés" repasse en Lecture
    When je passe le tableau des sites en mode "Édition"
    And je sélectionne le filtre "Sites non localisés" des sites
    Then le mode "Lecture" du tableau des sites est sélectionné
    And le bouton "Modifier" du tableau des sites est désactivé avec l'infobulle "L'édition n'est pas disponible pour les sites non-localisés"
    When je sélectionne le filtre "Tous mes sites" des sites
    Then le mode "Lecture" du tableau des sites est sélectionné
    And le bouton "Modifier" du tableau des sites est actif

  Scenario: Le bouton "Modifier" n'est actif qu'avec le droit d'écriture
    Given je n'ai pas le droit d'écriture sur les sites
    Then le bouton "Modifier" du tableau des sites est désactivé avec l'infobulle "Vous n'avez pas les droits nécessaires"

  # ─── Site non-localisé ───────────────────────────────────────────────────────

  @localisation-mock
  Scenario: Seule la ligne d'un site non-localisé est signalée en erreur dans "Tous mes sites"
    Then la ligne du site "e2e-localisation-non-localise" est signalée en erreur
    And aucun badge "Non-localisé" n'est affiché sur la ligne du site "e2e-localisation-non-localise"
    And la ligne du site "e2e-localisation-localise" n'est pas signalée en erreur
    And la ligne du site "e2e-localisation-sans-adresse" n'est pas signalée en erreur

  @localisation-mock
  Scenario: Le bouton "Localiser" n'apparaît qu'au survol d'une ligne non-localisée
    When je survole la ligne du site "e2e-localisation-non-localise"
    Then le bouton "Localiser" de la ligne du site "e2e-localisation-non-localise" est visible
    When je survole le bouton "Localiser" de la ligne du site "e2e-localisation-non-localise"
    Then l'infobulle "Parcelles cadastrales manquantes, cliquez ici pour localiser votre site." est affichée
    When je survole la ligne du site "e2e-localisation-localise"
    Then aucun bouton "Localiser" n'est visible sur la ligne du site "e2e-localisation-localise"

  @localisation-mock
  Scenario: Le filtre "Sites non localisés" signale les parcelles manquantes
    When je sélectionne le filtre "Sites non localisés" des sites
    Then la colonne "Parcelle(s)" de la ligne du site "e2e-localisation-non-localise" affiche "Manquante"

  # Le bandeau des sites non-localisés n'est pas encore reporté dans le header (IS-2203).
  @localisation-mock @fixme
  Scenario: Le filtre "Sites non localisés" explique l'absence de parcelles
    When je sélectionne le filtre "Sites non localisés" des sites
    Then le bandeau des sites non-localisés affiche "Un site non-localisé n'a aucune parcelle cadastrale associée"
