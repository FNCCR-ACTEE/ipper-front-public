@features/create-site
@domains/sites @domains/batiment @domains/adresses
Feature: Création d'un site

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Création de site"

  # ─────────────────────────────────────────────────
  # ÉTAPE 5 — Récapitulatif
  # ─────────────────────────────────────────────────

  Scenario: Le récapitulatif affiche toutes les informations du site et des bâtiments
    Given je suis à l'étape "Récapitulatif"
    Then le nom du site, l'adresse, l'usage et les références cadastrales sont affichés
    When je clique sur l'accordéon du bâtiment
    Then les détails du bâtiment sont affichés

  Scenario: La création échoue et affiche un message si l'API retourne une erreur
    Given je suis à l'étape "Récapitulatif"
    And l'API de création de site retourne une erreur
    When je clique sur "Créer le site"
    Then un message d'erreur est affiché
    And je reste sur le récapitulatif

  # ─────────────────────────────────────────────────
  # ÉTAPE 6 — Écran de succès
  # ─────────────────────────────────────────────────

  Scenario: L'écran de succès confirme la création et propose les actions suivantes
    Given j'ai créé le site "Mon Site Test" avec succès
    Then le nom "Mon Site Test" est affiché sur l'écran de succès
    When je clique sur "Ajouter un nouveau PDL à ce site"
    Then je suis redirigé vers la page de création d'un PDL pour ce site

  Scenario: Le lien "Continuer vers les sites" redirige vers la liste des sites
    Given j'ai créé un site avec succès
    When je clique sur "Continuer vers les sites"
    Then je suis redirigé vers la liste des sites

  # ─────────────────────────────────────────────────
  # Création complète — visibilité dans le tableau
  # ─────────────────────────────────────────────────

  Scenario: Parcours minimal de création de site
    When je sélectionne une parcelle sur la carte
    And je clique sur "Suivant"
    And je saisis "Site Minimal" dans le champ "Nom du site"
    And je sélectionne la première adresse disponible
    And je sélectionne l'usage "Alimentation en eau"
    And je clique sur "Suivant"
    And je clique sur "Suivant"
    And je saisis "Bâtiment A" dans le champ "Nom du bâtiment"
    And je sélectionne "Oui" pour le champ "Chauffé et/ou refroidi"
    And je renseigne la surface chauffée de chaque bâtiment
    And je clique sur le bouton Suivant de la création de site
    And je clique sur "Créer le site"
    Then l'écran de succès est affiché
    And le nom "Site Minimal" est affiché sur l'écran de succès
    When je clique sur "Continuer vers les sites"
    Then le site "Site Minimal" est visible dans le tableau des sites

  Scenario: Parcours complet avec deux bâtiments et tous les champs renseignés
    When je sélectionne deux parcelles sur la carte
    And je clique sur "Suivant"
    And je saisis "Site Complet" dans le champ "Nom du site"
    And je sélectionne la première adresse disponible
    And je sélectionne l'usage "Alimentation en eau"
    And je clique sur "Suivant"
    And je clique sur "Suivant"
    And je saisis "Bâtiment Principal" dans le champ "Nom du bâtiment" pour le bâtiment 1
    And je saisis "2010" dans le champ "Année de construction"
    And je saisis "200" dans le champ "Surface plancher"
    And je sélectionne "Non" pour le champ "Chauffé et/ou refroidi"
    And je clique sur "Bâtiment 2" dans la sidebar
    And je saisis "Bâtiment Annexe" dans le champ "Nom du bâtiment" pour le bâtiment 2
    And je sélectionne "Non" pour le champ "Chauffé et/ou refroidi"
    And je clique sur "Suivant"
    And je clique sur "Créer le site"
    Then l'écran de succès est affiché
    When je clique sur "Continuer vers les sites"
    Then le site "Site Complet" est visible dans le tableau des sites

  Scenario: Parcours avec allers-retours et modifications à plusieurs étapes
    When je sélectionne une parcelle sur la carte
    And je clique sur "Suivant"
    And je saisis "Site Initial" dans le champ "Nom du site"
    And je sélectionne la première adresse disponible
    And je sélectionne l'usage "Alimentation en eau"
    And je clique sur "Suivant"
    And je clique sur "Suivant"
    And je saisis "Bâtiment A" dans le champ "Nom du bâtiment"
    And je sélectionne "Oui" pour le champ "Chauffé et/ou refroidi"
    And je renseigne la surface chauffée de chaque bâtiment
    And je clique sur le bouton Suivant de la création de site
    Then le récapitulatif affiche l'usage "Alimentation en eau" et le bâtiment "Bâtiment A"
    When je clique sur "Précédent"
    And je modifie le nom du bâtiment en "Bâtiment Modifié"
    And je clique sur "Précédent"
    And je clique sur "Précédent"
    And je modifie l'usage en "Alimentation en eau"
    And je clique sur "Suivant"
    And je clique sur "Suivant"
    And je clique sur le bouton Suivant de la création de site
    Then le récapitulatif affiche l'usage "Alimentation en eau" et le bâtiment "Bâtiment Modifié"
    When je clique sur "Créer le site"
    Then l'écran de succès est affiché
    When je clique sur "Continuer vers les sites"
    Then le site "Site Initial" est visible dans le tableau des sites
