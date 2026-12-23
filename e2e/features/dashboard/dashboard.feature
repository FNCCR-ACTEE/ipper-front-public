@features/dashboard @features/favorite-op-selection
@domains/kpis @domains/op
Feature: Dashboard

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper

  Scenario: Le dashboard est la première page après connexion et affiche les KPI
    Then la page d'accueil est affichée
    And je dois avoir les kpis correctes sur mon dashboard

  Scenario: Le titre des KPIs affiche le nom de l'organisation sélectionnée
    Then le titre des KPIs mentionne le nom de l'organisation

  # ─── CTAs ─────────────────────────────────────────────────────────────────────

  Scenario: Les cartes d'action "Sites & bâtiments" et "Points de livraison" sont présentes
    Then la card "Sites & bâtiments" est affichée avec le bouton "Ajouter un site"
    And la card "Points de livraison" est affichée avec le bouton "Ajouter un PDL"

  Scenario: "Ajouter un site" depuis le dashboard ouvre le formulaire de création
    When je clique sur "Ajouter un site"
    Then je suis redirigé vers le formulaire de création de site

  Scenario: "Ajouter un PDL" depuis le dashboard ouvre le formulaire de création
    When je clique sur "Ajouter un PDL"
    Then je suis redirigé vers le formulaire de création d'un PDL

  # ─── Section "À faire" ────────────────────────────────────────────────────────

  Scenario: La section "À faire" guide vers la configuration des favoris
    Given la section "À faire" est affichée
    When je clique sur "Configurez vos favoris"
    Then le panneau de configuration du périmètre est ouvert
