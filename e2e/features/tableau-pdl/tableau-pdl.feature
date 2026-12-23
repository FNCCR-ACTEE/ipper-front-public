@features/pdls @features/pdl-details @features/table-toolbar
@domains/pdls
Feature: Tableau des points de livraison

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Points de livraison" avec l'OP "237500079"

  # ─── Visibilité du bouton filtre ─────────────────────────────────────────────

  Scenario: Le panneau de filtre par énergie s'ouvre et liste les types disponibles    
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    Then le panneau du filtre PDL "Type d'énergie" est affiché
    And le panneau de filtre liste au moins une valeur

  Scenario: Le bouton Filtrer est affiché quand la liste contient des PDL
    Then le bouton Filtrer du tableau des PDL est affiché

  Scenario: Le bouton filtre est masqué quand la liste de PDL est vide
    Given je me connecte à Ipper sur "Points de livraison" avec l'OP "219200466"
    Then le bouton Filtrer du tableau des PDL n'est pas affiché

  # ─── Application des filtres ─────────────────────────────────────────────────

  Scenario: Filtrer par un type d'énergie filtre le tableau et met à jour le compteur    
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    And je coche la valeur de filtre "Électricité"
    Then seules les lignes de type "Électricité" sont affichées dans le tableau des PDL
    And le filtre PDL "Type d'énergie" affiche un tag avec le nombre "1"

  Scenario: Filtrer par plusieurs types d'énergie affiche toutes les lignes correspondantes    
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    And je coche la valeur de filtre "Électricité"
    And je coche la valeur de filtre "Gaz naturel"
    Then des lignes de type "Électricité" et de type "Gaz naturel" sont affichées dans le tableau des PDL
    And le filtre PDL "Type d'énergie" affiche un tag avec le nombre "2"

  Scenario: Filtrer par type de rattachement se combine avec le type d'énergie
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    And je coche la valeur de filtre "Gaz naturel"
    And j'ouvre le filtre PDL "Type de rattachement"
    And je coche la valeur de filtre "Sites & bâtiments"
    Then seules les lignes de type "Gaz naturel" sont affichées dans le tableau des PDL
    And seules les lignes rattachées à "Sites & bâtiments" sont affichées dans le tableau des PDL
    And le filtre PDL "Type de rattachement" affiche un tag avec le nombre "1"

  # Le JDD de l'OP 237500079 n'a aucun PDL d'éclairage public
  Scenario: Filtrer par un type de rattachement absent du JDD ne liste aucun PDL
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type de rattachement"
    And je coche la valeur de filtre "Éclairage public"
    Then le message "Aucun PDL trouvé" est affiché à la place du tableau des PDL

  # ─── Fermeture et réinitialisation ───────────────────────────────────────────

  Scenario: Le panneau de filtre se ferme au clic en dehors    
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    Then le panneau du filtre PDL "Type d'énergie" est affiché
    When je clique en dehors du panneau de filtre
    Then le panneau du filtre PDL "Type d'énergie" est fermé

  Scenario: Décocher tous les filtres restaure l'affichage complet    
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    And je coche la valeur de filtre "Électricité"
    And je décoche la valeur de filtre "Électricité"
    Then tous les PDL sont affichés dans le tableau des PDL
    And le filtre PDL "Type d'énergie" n'affiche pas de tag

  Scenario: "Tout effacer" supprime tous les filtres et restaure l'affichage complet    
    And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    And je coche la valeur de filtre "Électricité"
    And je clique sur Tout effacer dans la ligne de filtres des PDL
    Then tous les PDL sont affichés dans le tableau des PDL
    And le filtre PDL "Type d'énergie" n'affiche pas de tag

  # ─── Recherche ───────────────────────────────────────────────────────────────

  Scenario: La recherche par identifiant PDL filtre le tableau en temps réel
    Given je charge l'identifiant PDL du setup tableau-pdl    
      And je saisis mon identifiant PDL dans le champ de recherche des PDL
    Then le tableau des PDL affiche exactement un résultat correspondant à mon identifiant PDL

  Scenario: La recherche par nom de site filtre le tableau    
    And je saisis "e2e-tableau-pdl" dans le champ de recherche des PDL
    Then le tableau des PDL affiche au moins un résultat

  Scenario: Une recherche sans résultat affiche un message dédié    
    And je saisis "ZZZZZZZZZZZZZZ" dans le champ de recherche des PDL
    Then le message "Aucun PDL trouvé" est affiché à la place du tableau des PDL

  Scenario: Vider le champ de recherche restaure la liste complète    
    And je saisis "ZZZZZZZZZZZZZZ" dans le champ de recherche des PDL
    And je vide le champ de recherche des PDL
    Then tous les PDL sont affichés dans le tableau des PDL

  # ─── Drawer de détails ───────────────────────────────────────────────────────

  Scenario: Cliquer sur un PDL ouvre le drawer de détails    
    And je clique sur le premier PDL du tableau
    Then le drawer de détails du PDL est affiché

  Scenario: Fermer le drawer revient à la liste des PDL    
    And je clique sur le premier PDL du tableau
    Then le drawer de détails du PDL est affiché
    When je ferme le drawer du PDL
    Then le drawer de détails du PDL n'est plus affiché

  # ─── Combinaison filtre + recherche ──────────────────────────────────────────

  Scenario: Un filtre énergie actif combiné à une recherche cumule les deux critères
    Given je charge l'identifiant PDL du setup tableau-pdl    
      And je déplie les filtres du tableau des PDL
    And j'ouvre le filtre PDL "Type d'énergie"
    And je coche la valeur de filtre "Électricité"
    And je saisis mon identifiant PDL dans le champ de recherche des PDL
    Then le tableau des PDL affiche exactement un résultat correspondant à mon identifiant PDL
    And le filtre PDL "Type d'énergie" affiche un tag avec le nombre "1"
