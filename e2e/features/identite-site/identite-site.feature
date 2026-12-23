@features/identite-site @features/site-details-navigation
@domains/sites @domains/batiment
Feature: Fiche d'identité d'un site

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Sites"

  # ── Statut de vérification ────────────────────────────────────────────────────

  Scenario: Le statut "Brouillon" est affiché par défaut sur une fiche site non vérifiée    
    And je clique sur un site au statut "non vérifié" dans le tableau
    Then le statut de la fiche site est "Brouillon"

  Scenario: Passage au statut "Vérifié" quand tous les champs obligatoires sont renseignés
    Given je suis sur la fiche du site "e2e-identite-verifie"
    When je clique sur le statut "Vérifié"
    Then le statut de la fiche site bascule sur "Vérifié"
    When je retourne au tableau des sites en fermant le drawer
    Then le statut "Vérifié" est affiché dans le tableau des sites pour ce site

  Scenario: La popin "informations manquantes" s'affiche si des champs obligatoires sont absents
    Given je suis sur la fiche du site "e2e-identite-site"
    When je clique sur le statut "Vérifié"
    Then la popin "Des informations sont manquantes" est affichée
    And le statut de la fiche site reste "Brouillon"

  Scenario: Le statut "Vérifié" ne peut pas être repassé à "Brouillon"
    Given je suis sur la fiche du site "e2e-identite-verifie"
    When je clique sur le statut "Brouillon"
    Then le statut de la fiche site reste "Vérifié"

  Scenario: La modification d'un champ ne change pas le statut "Vérifié"
    Given je suis sur la fiche du site "e2e-identite-verifie"
    When je modifie un champ de la fiche site
    Then le statut de la fiche site reste "Vérifié"

  # ── Édition de la fiche d'identité ───────────────────────────────────────────

  Scenario: Les champs de la fiche site sont en lecture seule par défaut
    Given je suis sur la fiche du site "e2e-identite-edition"
    Then le bouton "Modifier" est visible sur la fiche site
    And le bouton "Sauvegarder" n'est pas visible sur la fiche site

  Scenario: Le mode édition s'active en cliquant sur "Modifier"
    Given je suis sur la fiche du site "e2e-identite-edition"
    When je clique sur "Modifier" sur la fiche site
    Then le bouton "Sauvegarder" est visible sur la fiche site
    And le bouton "Annuler" est visible sur la fiche site
    And le bouton "Modifier" n'est pas visible sur la fiche site

  Scenario: L'annulation d'une modification restaure la valeur initiale du nom
    Given je suis sur la fiche du site "e2e-identite-edition"
    And je note le nom actuel du site
    When je clique sur "Modifier" sur la fiche site
    And je modifie le nom du site avec "Nom temporaire annulation"
    And je clique sur "Annuler" sur la fiche site
    Then le nom du site est identique à la valeur initiale notée
    And le mode édition de la fiche site est désactivé

  Scenario: Un message d'erreur s'affiche si le nom du site dépasse 50 caractères
    Given je suis sur la fiche du site "e2e-identite-edition"
    When je clique sur "Modifier" sur la fiche site
    And je saisis un nom de site trop long
    Then un message d'erreur de validation est affiché sur la fiche site

  Scenario: Un message d'erreur s'affiche si le nom du site contient des caractères spéciaux interdits
    Given je suis sur la fiche du site "e2e-identite-edition"
    When je clique sur "Modifier" sur la fiche site
    And je saisis un nom de site avec des caractères spéciaux interdits
    Then un message d'erreur de validation est affiché sur la fiche site

  # ── Bâtiments du site ────────────────────────────────────────────────────────

  Scenario: La liste des bâtiments du site est affichée
    Given je suis sur la fiche du site "e2e-identite-edition"
    Then la liste des bâtiments du site est affichée

  Scenario: Cliquer sur un bâtiment navigue vers sa fiche d'identité
    Given je suis sur la fiche du site "e2e-identite-edition"
    When je clique sur le premier bâtiment de la liste
    Then je suis redirigé vers la fiche d'identité du bâtiment

  # ── Site non-localisé ────────────────────────────────────────────────────────

  @localisation-mock
  Scenario: Le tag "Site non-localisé" est affiché dans l'en-tête de la fiche
    Given je suis sur la fiche du site "e2e-localisation-non-localise"
    Then le badge "Site non-localisé" est affiché dans l'en-tête de la fiche site, visible sans scroll
    And le statut et les actions de l'en-tête de la fiche site restent affichés

  @localisation-mock
  Scenario: La card "Pourquoi mon site est non-localisé ?" est affichée sous l'en-tête
    Given je suis sur la fiche du site "e2e-localisation-non-localise"
    Then la card "Pourquoi mon site est non-localisé ?" est affichée
    And la card "Pourquoi mon site est non-localisé ?" contient un texte explicatif
    And la card "Pourquoi mon site est non-localisé ?" contient le bouton "Je localise mon site sur la carte"

  @localisation-mock
  Scenario: L'adresse importée non reconnue est affichée avec le tag "Import non reconnu"
    Given je suis sur la fiche du site "e2e-localisation-non-localise"
    Then le champ "Adresse principale du site" affiche "40 Rue de Fontenay 94300 Vincennes"
    And le tag "Import non reconnu" est affiché à côté de l'adresse
    And le survol du tag "Import non reconnu" affiche l'infobulle "Adresse non vérifiée"

  @localisation-mock
  Scenario: L'adresse saisie manuellement est affichée avec le tag "Saisie manuelle"
    Given je suis sur la fiche du site "e2e-localisation-adresse-manuelle"
    Then le champ "Adresse principale du site" affiche "12 Chemin des Vignes 06300 Nice"
    And le tag "Saisie manuelle" est affiché à côté de l'adresse
    And le survol du tag "Saisie manuelle" affiche l'infobulle "Adresse non vérifiée"

  @localisation-mock
  Scenario: Le champ adresse affiche "Manquante" en rouge si aucune adresse n'est renseignée
    Given je suis sur la fiche du site "e2e-localisation-sans-adresse"
    Then le champ "Adresse principale du site" affiche "Manquante" en rouge

  @localisation-mock
  Scenario: Le panneau cartographie affiche un empty state et un encart "RNB non-associés"
    Given je suis sur la fiche du site "e2e-localisation-non-localise"
    Then la carte 3D n'est pas affichée, un empty state est affiché à la place
    And un encart "RNB non-associés" invitant à configurer le site est affiché sous l'empty state

  @localisation-mock
  Scenario: La fiche d'un site localisé n'affiche aucun marqueur de non-localisation
    Given je suis sur la fiche du site "e2e-localisation-localise"
    Then aucun badge "Site non-localisé" n'est affiché dans l'en-tête de la fiche site
    And la card "Pourquoi mon site est non-localisé ?" n'est pas affichée
    And aucun tag d'adresse non vérifiée n'est affiché dans la fiche site
