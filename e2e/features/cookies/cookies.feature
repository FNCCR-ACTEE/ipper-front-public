@features/ui
Feature: Gestion des cookies (tarteaucitron)

  # Ces scénarios nécessitent le vrai tarteaucitron (non mocké).
  # La fixture authenticatedPage supprime la mock route avant chaque navigation dans les steps.

  Scenario: La bannière cookies s'affiche au premier chargement de l'application
    Given je navigue vers l'application sans consentement cookies préalable
    Then la bannière de gestion des cookies est visible

  Scenario: Accepter tous les cookies ferme la bannière
    Given la bannière de gestion des cookies est affichée
    When je clique sur "Tout accepter" dans la bannière cookies
    Then la bannière de gestion des cookies n'est plus visible

  Scenario: Refuser tous les cookies ferme la bannière
    Given la bannière de gestion des cookies est affichée
    When je clique sur "Tout refuser" dans la bannière cookies
    Then la bannière de gestion des cookies n'est plus visible

  Scenario: Le consentement cookies persiste après rechargement de la page
    Given j'ai accepté tous les cookies
    When je recharge la page
    Then la bannière de gestion des cookies ne s'affiche pas

  Scenario: La page de politique de cookies affiche les actions disponibles
    Given je navigue vers la page de politique des cookies
    Then la page de politique de cookies est affichée
    And le bouton "Gestion des cookies" est présent
    And le bouton "Désactiver la mesure d'audience Eulerian" est présent
    And le bouton "Retour à l'accueil" est présent

  Scenario: Le panneau de gestion des cookies peut être rouvert depuis la page dédiée
    Given j'ai accepté tous les cookies
    And je navigue vers la page de politique des cookies
    When je clique sur "Gestion des cookies"
    Then le panneau de gestion des cookies s'ouvre

  Scenario: Le bouton "Retour à l'accueil" redirige vers l'application
    Given je navigue vers la page de politique des cookies
    When je clique sur "Retour à l'accueil"
    Then la page d'accueil est affichée
