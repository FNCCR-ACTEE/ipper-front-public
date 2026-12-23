@features/vehicules
@domains/consommation-vehicules
Feature: Gestion des consommations véhicules

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Véhicules"

  # ── Affichage ────────────────────────────────────────────────────────────────

  Scenario: La page Véhicules affiche le graphique, les filtres et l'historique des données seedées    
    Then le graphique de consommation véhicules est affiché
    And les filtres "Tous", "Essence", "Diesel", "GNR" sont disponibles sous l'onglet "Thermique"
    And l'onglet "Électrique" est disponible
    And l'historique contient une entrée pour l'année "2022"
    And l'historique contient une entrée pour l'année "2023"

  Scenario: Chaque entrée de l'historique affiche les données des 4 types d'énergie    
    Then la card "2022" affiche les consommations pour "Essence", "Diesel", "GNR" et "Électrique"

  # ── Filtres graphique ─────────────────────────────────────────────────────────

  Scenario: Le graphique affiche les données thermiques agrégées par défaut   
     Then le filtre "Tous" est actif
    And le titre du graphique indique "thermique"

  Scenario: La sélection du filtre Essence met à jour le graphique    
    And je sélectionne le filtre véhicules "Essence"
    Then le filtre "Essence" est actif
    And le titre du graphique indique "essence"

  Scenario: La sélection du filtre Diesel met à jour le graphique    
    And je sélectionne le filtre véhicules "Diesel"
    Then le filtre "Diesel" est actif
    And le titre du graphique indique "diesel"

  Scenario: Le passage en mode Électrique met à jour le graphique    
    And je clique sur l'onglet véhicules "Électrique"
    Then l'onglet "Électrique" est actif
    And le titre du graphique indique "électrique"

  # ── Ajout ────────────────────────────────────────────────────────────────────

  Scenario: Le formulaire d'ajout propose uniquement les années sans données    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    Then les années "2022" et "2023" ne sont pas proposées dans le sélecteur d'année

  Scenario: Une consommation peut être ajoutée pour une année manquante    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je sélectionne l'année "2021" dans le formulaire véhicules
    And je renseigne les consommations pour tous les types de véhicules
    And je valide l'ajout des consommations véhicules
    Then une notification de succès véhicules est affichée
    And l'historique contient une entrée pour l'année "2021"

  Scenario: L'annulation du formulaire d'ajout ne crée pas d'entrée dans l'historique    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je sélectionne l'année "2024" dans le formulaire véhicules
    And je renseigne les consommations pour tous les types de véhicules
    And je clique sur "Annuler"
    Then l'historique ne contient pas d'entrée pour l'année "2024"

  # ── Validation formulaire d'ajout ─────────────────────────────────────────────

  Scenario: Le bouton Valider est désactivé tant qu'aucune donnée n'est saisie    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    Then le bouton "Valider" est désactivé

  Scenario: Renseigner un nombre de véhicules sans consommation empêche la validation    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je renseigne uniquement le nombre de véhicules "Essence" sans la consommation associée
    Then le bouton "Valider" est désactivé

  Scenario: Renseigner une consommation sans nombre de véhicules empêche la validation    
    And je clique sur "Renseigner des données"
    And la modale est ouverte
    And je renseigne uniquement la consommation "Essence" sans le nombre de véhicules associé
    Then le bouton "Valider" est désactivé

  # ── Modification ─────────────────────────────────────────────────────────────

  Scenario: Une consommation existante peut être modifiée depuis l'historique    
    And je clique sur "Modifier" pour l'année "2022"
    And la modale est ouverte
    And je modifie la consommation "Essence" dans le formulaire véhicules
    And je clique sur "Valider"
    Then une notification de succès véhicules est affichée
    And l'historique affiche la valeur essence modifiée pour l'année "2022"

  Scenario: L'année n'est pas modifiable dans le formulaire d'édition    
    And je clique sur "Modifier" pour l'année "2022"
    And la modale est ouverte
    Then l'année "2022" est affichée en lecture seule dans le formulaire véhicules
