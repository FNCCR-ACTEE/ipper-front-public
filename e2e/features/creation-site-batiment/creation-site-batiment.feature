@features/create-site
@domains/sites @domains/batiment @domains/adresses
Feature: Création d'un site

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Création de site"

  # ─────────────────────────────────────────────────
  # ÉTAPE 1 — Identification du site (sans adresse suggérée)
  # ─────────────────────────────────────────────────

  Scenario: Sans adresse suggérée, la saisie manuelle est proposée
    Given je suis à l'étape "Identification du site" avec une parcelle sans adresses
    Then la saisie manuelle d'adresse est proposée

  Scenario: Sans adresse suggérée sur plusieurs parcelles, la saisie manuelle reste proposée
    Given je suis à l'étape "Identification du site" avec deux parcelles sans adresses
    Then la saisie manuelle d'adresse est proposée

  # ─────────────────────────────────────────────────
  # ÉTAPE 3 — Rationalisation des bâtiments
  # ─────────────────────────────────────────────────

  Scenario: Les RNBs sont automatiquement groupés en bâtiments à l'entrée de l'étape
    Given je suis à l'étape "Rationalisation des bâtiments"
    Then au moins un bâtiment est affiché dans la liste de groupement

  Scenario: Les RNBs peuvent être répartis manuellement entre bâtiments et RNBs dissociés
    Given je suis à l'étape "Rationalisation des bâtiments" avec au moins deux bâtiments
    When je glisse le premier RNB du bâtiment "Bâtiment 1" vers le bâtiment "Bâtiment 2"
    Then le RNB apparaît dans le bâtiment "Bâtiment 2"
    And le RNB n'apparaît plus dans le bâtiment "Bâtiment 1"
    When je glisse un RNB du bâtiment "Bâtiment 2" vers la zone "RNBs dissociés"
    Then le RNB apparaît dans la liste des RNBs dissociés

  Scenario: Un bâtiment peut être ajouté, renommé puis supprimé
    Given je suis à l'étape "Rationalisation des bâtiments"
    When je clique sur "Nouveau bâtiment"
    Then un nouveau bâtiment apparaît dans la liste
    When je clique sur l'icône de renommage de ce bâtiment
    And je saisis "Annexe" dans la modale de renommage
    And je confirme le renommage
    Then le bâtiment s'appelle "Annexe" dans la liste
    When je clique sur l'icône de suppression du bâtiment "Annexe"
    And je confirme la suppression dans la modale
    Then le bâtiment "Annexe" n'existe plus dans la liste

  Scenario: La suppression d'un bâtiment non vide déplace ses RNBs vers les dissociés
    Given je suis à l'étape "Rationalisation des bâtiments"
    And le bâtiment "Bâtiment 1" contient au moins un RNB
    When je clique sur l'icône de suppression du bâtiment "Bâtiment 1"
    And je confirme la suppression dans la modale
    Then les RNBs du bâtiment supprimé sont présents dans la zone "RNBs dissociés"

  Scenario: La progression est bloquée puis débloquée selon qu'un bâtiment est vide ou non
    Given je suis à l'étape "Rationalisation des bâtiments"
    When je clique sur "Nouveau bâtiment"
    And je clique sur le bouton Suivant de la création de site
    Then la modale de validation de répartition est affichée
    And je reste à l'étape "Rationalisation des bâtiments"
    When je glisse un RNB dissocié vers ce nouveau bâtiment
    And je clique sur le bouton Suivant de la création de site
    Then l'étape courante est "Informations des bâtiments"

  Scenario: Le reset des bâtiments recalcule l'auto-groupement après confirmation
    Given je suis à l'étape "Rationalisation des bâtiments"
    When je déplace manuellement un RNB vers un autre bâtiment
    And je clique sur "Réinitialiser la répartition"
    And je confirme dans la modale de réinitialisation
    Then les bâtiments sont recalculés automatiquement par contiguïté

  Scenario: Le retour à l'étape 1 depuis l'étape 2 conserve les données du site
    Given je suis à l'étape "Rationalisation des bâtiments"
    When je clique sur le bouton Précédent de la création de site
    Then l'étape courante est "Identification du site"
    And le champ "Nom du site" contient la valeur précédemment saisie

  # ─────────────────────────────────────────────────
  # ÉTAPE 4 — Informations des bâtiments
  # ─────────────────────────────────────────────────

  Scenario: La navigation dans la sidebar met à jour le formulaire affiché
    Given je suis à l'étape "Informations des bâtiments" avec au moins deux bâtiments
    When je clique sur "Bâtiment 2" dans la sidebar
    Then le formulaire du bâtiment sélectionné porte le titre "Bâtiment 2"
    When je clique sur "Bâtiment 1" dans la sidebar
    Then le formulaire du bâtiment sélectionné porte le titre "Bâtiment 1"

  Scenario Outline: Une valeur invalide dans le nom du bâtiment affiche l'erreur correspondante
    Given je suis à l'étape "Informations des bâtiments"
    When je saisis "<valeur>" dans le champ "Nom du bâtiment"
    Then l'erreur "<erreur>" est affichée sur le champ "Nom du bâtiment"

    Examples:
      | valeur                                                | erreur |
      | AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | ER_007 |
      | Mon bâtiment <>                                       | ER_008 |

  Scenario: Un champ obligatoire vide bloque la progression
    Given je suis à l'étape "Informations des bâtiments"
    When je laisse le champ "Nom du bâtiment" sans valeur
    Then l'erreur "ER_002" est affichée sur le champ "Nom du bâtiment"
    And le bouton "Suivant" de la création de site est désactivé

  Scenario: Deux bâtiments portant le même nom bloquent la progression
    Given je suis à l'étape "Informations des bâtiments" avec au moins deux bâtiments
    When je clique sur "Bâtiment 2" dans la sidebar
    And je saisis "Bâtiment 1" dans le champ "Nom du bâtiment"
    Then l'erreur "ER_021" est affichée sur le champ "Nom du bâtiment"
    And le bouton "Suivant" de la création de site est désactivé

  Scenario Outline: Une surface plancher invalide affiche l'erreur correspondante
    Given je suis à l'étape "Informations des bâtiments"
    When je saisis "<valeur>" dans le champ "Surface plancher"
    Then l'erreur "<erreur>" est affichée sur le champ "Surface plancher"

    Examples:
      | valeur | erreur |
      | -10    | ER_047 |
      | 12.5   | ER_013 |

  Scenario: Le retour à l'étape 2 depuis l'étape 3 conserve les groupements de bâtiments
    Given je suis à l'étape "Informations des bâtiments"
    When je clique sur le bouton Précédent de la création de site
    Then l'étape courante est "Rationalisation des bâtiments"
    And les groupements de bâtiments sont identiques à ce qui avait été configuré

  Scenario: Une modification du nom du bâtiment est reflétée dans le récapitulatif
    Given je suis à l'étape "Informations des bâtiments"
    When je saisis "Immeuble Central" dans le champ "Nom du bâtiment"
    And je renseigne la surface chauffée de chaque bâtiment
    And je clique sur le bouton Suivant de la création de site
    Then l'étape courante est "Récapitulatif"
    And le récapitulatif affiche "Immeuble Central" pour le premier bâtiment