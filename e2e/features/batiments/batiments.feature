@features/identite-batiment @features/site-details-navigation @features/site-details-batiments-hpe
@domains/batiment @domains/sites @domains/adresses
Feature: Fiche d'identité d'un bâtiment

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper

  # ── Navigation ────────────────────────────────────────────────────────────────

  Scenario: La fiche d'identité du bâtiment s'affiche après sélection dans la liste
    Given je suis sur la fiche du site "e2e-batiments"
    When je clique sur le premier bâtiment dans la liste
    Then je suis sur la page d'identité du bâtiment

  # ── Formulaire Surface ────────────────────────────────────────────────────────

  Scenario: La sauvegarde de la surface plancher est confirmée et la nouvelle valeur est affichée
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Surface
    And je modifie la surface plancher et je garde la nouvelle valeur en mémoire
    And je sauvegarde les modifications de la section Surface
    Then la notification de succès de mise à jour des surfaces est affichée
    And la surface plancher modifiée est affichée dans la section Surface

  Scenario: Un message d'erreur s'affiche si la surface plancher contient un nombre décimal
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Surface
    And je saisis "12.5" dans le champ "Surface plancher"
    Then un message d'erreur de validation est affiché dans la section Surface
    And le bouton "Sauvegarder" est désactivé dans la section "Surface"

  Scenario: Un message d'erreur s'affiche si la surface plancher est inférieure à 1
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Surface
    And je saisis "0" dans le champ "Surface plancher"
    Then un message d'erreur de validation est affiché dans la section Surface
    And le bouton "Sauvegarder" est désactivé dans la section "Surface"

  Scenario: Le formulaire Informations générales est bloqué quand Surface est en édition
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Surface
    Then le bouton "Modifier" est désactivé dans la section "Informations générales"

  # ── Formulaire Informations générales ─────────────────────────────────────────

  Scenario: La sauvegarde du nom est confirmée et le nom est mis à jour dans l'en-tête
    Given je suis sur la fiche du bâtiment "Bâtiment 2"
    When je clique sur Modifier dans la section Informations générales
    And je modifie le nom du bâtiment et je garde la nouvelle valeur en mémoire
    And je sauvegarde les modifications de la section Informations générales
    Then la notification de succès de mise à jour du bâtiment est affichée
    And le nom modifié est affiché dans l'en-tête du bâtiment

  Scenario: La sélection et sauvegarde d'une adresse est confirmée par une notification
    Given je suis sur la fiche du bâtiment "Bâtiment 3"
    When je clique sur Modifier dans la section Informations générales
    And j'ouvre le menu déroulant "Adresse du bâtiment"
    Then le menu déroulant affiche au moins une adresse disponible
    When je sélectionne la première adresse du bâtiment
    And je sauvegarde les modifications de la section Informations générales
    Then la notification de succès de mise à jour du bâtiment est affichée

  Scenario: La sauvegarde d'un nouvel usage met à jour le badge dans l'en-tête
    Given je suis sur la fiche du bâtiment "Bâtiment 3"
    When je clique sur Modifier dans la section Informations générales
    And je modifie l'usage principal du bâtiment et je garde la nouvelle valeur en mémoire
    And je sauvegarde les modifications de la section Informations générales
    Then la notification de succès de mise à jour du bâtiment est affichée
    And l'usage principal modifié est affiché dans l'en-tête du bâtiment

  Scenario: Un message d'erreur s'affiche si le nom dépasse 50 caractères
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Informations générales
    And je saisis un nom de bâtiment de plus de 50 caractères
    Then un message d'erreur de validation est affiché dans la section Informations générales
    And le bouton "Sauvegarder" est désactivé dans la section "Informations générales"

  Scenario: Un message d'erreur s'affiche si le nom contient des caractères spéciaux interdits
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Informations générales
    And je saisis un nom de bâtiment avec des caractères spéciaux interdits
    Then un message d'erreur de validation est affiché dans la section Informations générales
    And le bouton "Sauvegarder" est désactivé dans la section "Informations générales"

  Scenario: Un message d'erreur s'affiche si l'année de construction est dans le futur
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Informations générales
    And je saisis "2099" dans le champ "Année de construction"
    Then un message d'erreur de validation est affiché dans la section Informations générales

  Scenario: Le formulaire Surface est bloqué quand Informations générales est en édition
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur Modifier dans la section Informations générales
    Then le bouton "Modifier" est désactivé dans la section "Surface"

  # ── Carte Niveau de Performance Énergétique (HPE) ────────────────────────────

  Scenario: Renseigner le niveau HPE "Non atteint" met à jour la carte HPE
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment non-performant" dans la modale
    And je valide la modale de performance énergétique
    Then la notification de succès de mise à jour du niveau HPE est affichée
    And le niveau "bâtiment non-performant" est affiché dans la section HPE

  Scenario: Renseigner le niveau HPE "En cours" affiche la référence audit dans la carte
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment non-performant - démarche en cours" dans la modale
    And je renseigne les informations de l'audit HPE
    And je valide la modale de performance énergétique
    Then la notification de succès de mise à jour du niveau HPE est affichée
    And le niveau "bâtiment non-performant - démarche en cours" est affiché dans la section HPE
    And la référence audit "AUD-E2E-001" est affichée dans la carte HPE

  Scenario: Renseigner le niveau HPE "Atteint" affiche la date d'atteinte dans la carte
    Given je suis sur la fiche du bâtiment "Bâtiment 1"
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment performant" dans la modale
    And je renseigne la date d'atteinte du niveau HPE
    And je valide la modale de performance énergétique
    Then la notification de succès de mise à jour du niveau HPE est affichée
    And le niveau "bâtiment performant" est affiché dans la section HPE

  Scenario: Annuler la modale HPE ne modifie pas le niveau affiché
    Given je suis sur la fiche du bâtiment "Bâtiment 4"
    And je note le statut HPE actuel
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment non-performant" dans la modale
    And j'annule la modale de performance énergétique
    Then la modale HPE est fermée
    And le statut HPE est identique au statut noté

  Scenario: Le bouton "Valider" est activé sans les détails facultatifs pour "En cours"
    Given je suis sur la fiche du bâtiment "Bâtiment 3"
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment non-performant - démarche en cours" dans la modale
    Then le bouton "Valider" est activé

  Scenario: Un message d'erreur de plage de dates s'affiche si la date d'atteinte précède la date de réalisation
    Given je suis sur la fiche du bâtiment "Bâtiment 3"
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment non-performant - démarche en cours" dans la modale
    And je saisis "AUDIT-E2E-001" dans le champ "Référence de l'audit"
    And je saisis "15/06/2024" dans le champ "Date de réalisation de l'audit"
    And je saisis "01/01/2024" dans le champ "Date prévue d'amélioration de performance"
    Then un message d'erreur de plage de dates est affiché dans la modale HPE

  Scenario: Un message d'erreur s'affiche si la date d'atteinte HPE est dans le futur
    Given je suis sur la fiche du bâtiment "Bâtiment 4"
    When je clique sur le bouton HPE de la section
    And je sélectionne le niveau "bâtiment performant" dans la modale
    And je saisis une date future dans le champ "Date à laquelle le bâtiment a été performant"
    Then un message d'erreur est affiché dans la modale HPE
    And le bouton "Valider" est désactivé

  Scenario: Le bouton HPE est désactivé quand un formulaire est en cours d'édition
    Given je suis sur la fiche du bâtiment "Bâtiment 3"
    When je clique sur Modifier dans la section Surface
    Then le bouton de la carte HPE est désactivé
