@features/eclairage-public
@domains/consommation-eclairage-public
Feature: Gestion des consommations éclairage public

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Éclairage public"

  # ── Affichage ────────────────────────────────────────────────────────────────

  Scenario: La page Éclairage public affiche le graphique et l'historique des données seedées    
    Then le graphique de consommation éclairage public est affiché
    And l'historique contient une entrée pour l'année "2022"
    And l'historique contient une entrée pour l'année "2023"

  Scenario: Chaque entrée de l'historique affiche les points lumineux et la consommation    
    Then la card "2022" affiche les données "Points lumineux" et "Consommation"

  # ── Ajout ────────────────────────────────────────────────────────────────────

  Scenario: Le formulaire d'ajout propose uniquement les années sans données    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    Then les années "2022" et "2023" ne sont pas proposées dans le sélecteur d'année

  Scenario: Une consommation peut être ajoutée pour une année manquante    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je sélectionne l'année "2021" dans le formulaire éclairage public
    And je saisis "600" dans le champ "Nombre d'unités"
    And je saisis "120000" dans le champ "Consommation annuelle en KWh"
    And je valide l'ajout des consommations éclairage public
    Then une notification de succès éclairage public est affichée
    And l'historique contient une entrée pour l'année "2021"

  Scenario: L'annulation du formulaire d'ajout ne crée pas d'entrée dans l'historique    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je sélectionne l'année "2024" dans le formulaire éclairage public
    And je saisis "600" dans le champ "Nombre d'unités"
    And je saisis "120000" dans le champ "Consommation annuelle en KWh"
    And je clique sur "Annuler"
    Then l'historique ne contient pas d'entrée pour l'année "2024"

  # ── Validation formulaire d'ajout ─────────────────────────────────────────────

  Scenario: Le bouton Valider est désactivé tant qu'aucune donnée n'est saisie    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    Then le bouton "Valider" est désactivé

  Scenario: Renseigner uniquement le nombre de points lumineux empêche la validation    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je saisis "600" dans le champ "Nombre d'unités"
    Then le bouton "Valider" est désactivé

  Scenario: Renseigner uniquement la consommation sans les points lumineux empêche la validation    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je saisis "120000" dans le champ "Consommation annuelle en KWh"
    Then le bouton "Valider" est désactivé

  # ── Modification ─────────────────────────────────────────────────────────────

  Scenario: Une consommation existante peut être modifiée depuis l'historique    
    And je clique sur "Modifier" pour l'année "2022"
    And la modale est ouverte
    And je modifie la consommation éclairage public dans le formulaire
    And je clique sur "Valider"
    Then une notification de succès éclairage public est affichée
    And l'historique affiche la valeur de consommation modifiée pour l'année "2022"

  Scenario: L'année n'est pas modifiable dans le formulaire d'édition    
    And je clique sur "Modifier" pour l'année "2022"
    And la modale est ouverte
    Then l'année "2022" est affichée en lecture seule dans le formulaire éclairage public
