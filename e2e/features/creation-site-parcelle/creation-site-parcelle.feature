@features/create-site
@domains/sites @domains/batiment @domains/adresses
Feature: Création d'un site

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Création de site"

  # ─────────────────────────────────────────────────
  # ÉTAPE 0 — Définition des parcelles
  # ─────────────────────────────────────────────────

  Scenario: La sélection et désélection de parcelles contrôlent l'accès à l'étape suivante
    Then le bouton "Suivant" de la création de site est désactivé
    When je sélectionne une parcelle sur la carte
    Then la parcelle apparaît dans la liste de sélection
    And le bouton "Suivant" de la création de site est activé
    When je supprime la parcelle de la liste
    Then la liste de sélection est vide
    And le bouton "Suivant" de la création de site est désactivé

  Scenario: Plusieurs parcelles peuvent être sélectionnées simultanément
    When je sélectionne deux parcelles sur la carte
    Then la liste de sélection contient 2 parcelles

  # ─────────────────────────────────────────────────
  # ÉTAPE 1 — Identification du site
  # ─────────────────────────────────────────────────

  Scenario: Le bouton "Suivant" s'active uniquement quand les trois champs obligatoires sont valides
    Given je suis à l'étape "Identification du site"
    When je saisis "Mon site" dans le champ "Nom du site"
    And je sélectionne la première adresse disponible
    And je sélectionne l'usage "Administratif"
    Then le bouton "Suivant" de la création de site est activé

  Scenario Outline: Un champ obligatoire manquant affiche une erreur et bloque la progression
    Given je suis à l'étape "Identification du site" avec les champs "<autres_champs>" remplis
    When je laisse le champ "<champ>" sans valeur
    Then l'erreur "ER_002" est affichée sur le champ "<champ>"
    And le bouton "Suivant" de la création de site est désactivé

    Examples:
      | champ                | autres_champs                   |
      | Nom du site          | adresse principale, usage       |
      | Adresse principale   | nom du site, usage              |
      | Usage principal      | nom du site, adresse principale |

  Scenario Outline: Une valeur au format invalide dans le nom du site affiche l'erreur correspondante
    Given je suis à l'étape "Identification du site"
    When je saisis "<valeur>" dans le champ "Nom du site"
    Then l'erreur "<erreur>" est affichée sur le champ "Nom du site"
    And le bouton "Suivant" de la création de site est désactivé

    Examples:
      | valeur                                                | erreur |
      | AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | ER_007 |
      | Mon site <>                                           | ER_008 |

  Scenario: Les données saisies en étape 1 sont conservées après un aller-retour en étape 0
    Given je suis à l'étape "Identification du site"
    When je saisis "Mon site" dans le champ "Nom du site"
    And je sélectionne la première adresse disponible
    And je sélectionne l'usage "Administratif"
    And je clique sur "Modifier la sélection de parcelles"
    And je clique sur le bouton Suivant de la création de site
    Then le champ "Nom du site" contient "Mon site"
    And l'usage "Administratif" est sélectionné

  Scenario: L'ajout d'une parcelle depuis l'étape 0 met à jour la liste d'adresses en étape 1
    Given je suis à l'étape "Identification du site"
    When je clique sur "Modifier la sélection de parcelles"
    And je sélectionne une deuxième parcelle sur la carte
    And je clique sur le bouton Suivant de la création de site
    Then la liste des adresses disponibles contient des adresses des deux parcelles

  # ─────────────────────────────────────────────────
  # ÉTAPE 1 — Identification du site (sans adresse suggérée)
  # ─────────────────────────────────────────────────

  Scenario: Sans adresse suggérée, la saisie manuelle est proposée
    Given je suis à l'étape "Identification du site" avec une parcelle sans adresses
    Then la saisie manuelle d'adresse est proposée

  Scenario: Sans adresse suggérée sur plusieurs parcelles, la saisie manuelle reste proposée
    Given je suis à l'étape "Identification du site" avec deux parcelles sans adresses
    Then la saisie manuelle d'adresse est proposée