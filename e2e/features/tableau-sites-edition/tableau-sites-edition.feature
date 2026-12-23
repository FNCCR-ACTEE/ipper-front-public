@features/site-table @features/site-header @domains/sites @domains/batiment
Feature: Édition inline du tableau des sites

  # Jeu de données créé par le setup :
  #   e2e-tableau-edition-site — MAIRIE · 2 bâtiments e2e-tableau-edition-bat (150 m²)
  #   et e2e-tableau-edition-second-bat (35 m², HPE atteint), triés dans cet ordre.
  #   e2e-tableau-verif-complet — brouillon, données obligatoires complètes.
  #   e2e-tableau-verif-incomplet — brouillon, bâtiment sans usage ni adresse.
  #   e2e-tableau-suppression-site — sans PDL, supprimé par le scénario de suppression.
  # Les steps de cellule sans qualificatif visent la première sous-ligne bâtiment ;
  # « du 2e bâtiment » vise la seconde.

  Background:
    Given l'application Ipper est démarrée
    And je me connecte à Ipper sur "Sites" avec l'OP "237500079"
    And je saisis "e2e-tableau-edition" dans le champ de recherche des sites
    And je passe le tableau des sites en mode "Édition"
    And le site "e2e-tableau-edition-site" est déplié avec 2 bâtiments dans le tableau des sites en mode Édition

  Scenario: Modifier le nom d'un bâtiment sauvegarde automatiquement et affiche "Sauvegardé"
    When je saisis "e2e-tableau-edition-bat-renomme" dans la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    And je quitte la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    Then l'indicateur de sauvegarde affiche "Sauvegardé il y a 0 min"
    When je recharge la page
    And je saisis "e2e-tableau-edition" dans le champ de recherche des sites
    And je passe le tableau des sites en mode "Édition"
    Then la cellule "Nom du bâtiment" du tableau des sites en mode Édition contient "e2e-tableau-edition-bat-renomme"

  Scenario: Changer l'usage d'un bâtiment sauvegarde automatiquement
    When je choisis "Bibliothèque / médiathèque" dans la cellule "Usage du bâtiment" du tableau des sites en mode Édition
    Then l'indicateur de sauvegarde affiche "Sauvegardé il y a 0 min"
    When je recharge la page
    And je saisis "e2e-tableau-edition" dans le champ de recherche des sites
    And je passe le tableau des sites en mode "Édition"
    Then la cellule "Usage du bâtiment" du tableau des sites en mode Édition affiche "Bibliothèque / médiathèque"

  Scenario: Un nom vide bloque la sortie de la cellule avec la popin "Erreur de saisie"
    When je saisis "" dans la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    And je quitte la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    Then la popin "Erreur de saisie" est affichée
    And la popin "Erreur de saisie" signale une erreur sur le champ "Nom"
    When je clique sur "J'ai compris"
    Then le focus est sur la cellule "Nom du bâtiment" du tableau des sites en mode Édition

  Scenario: Le retour en Lecture est bloqué tant qu'une cellule est en erreur
    When je saisis "" dans la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    And je passe le tableau des sites en mode "Lecture"
    Then la popin "Erreur de saisie" est affichée
    When je clique sur "J'ai compris"
    Then le mode "Édition" du tableau des sites est sélectionné

  Scenario: Une surface décimale affiche l'erreur dans la cellule
    When je saisis "150.5" dans la cellule "Surface du bâtiment (m²)" du tableau des sites en mode Édition
    Then la cellule "Surface du bâtiment (m²)" du tableau des sites en mode Édition affiche l'erreur "ER_013"

  Scenario: Modifier l'année de construction sauvegarde automatiquement
    When je saisis "1998" dans la cellule "Année de construction" du tableau des sites en mode Édition
    And je quitte la cellule "Année de construction" du tableau des sites en mode Édition
    Then l'indicateur de sauvegarde affiche "Sauvegardé il y a 0 min"
    When je recharge la page
    And je saisis "e2e-tableau-edition" dans le champ de recherche des sites
    And je passe le tableau des sites en mode "Édition"
    Then la cellule "Année de construction" du tableau des sites en mode Édition contient "1998"

  Scenario: Passer Chauffé/refroidi à Non désactive la surface chauffée
    When je choisis "Oui" dans la cellule "Chauffé/refroidi" du tableau des sites en mode Édition
    Then la cellule "Surface chauffée (m²)" du tableau des sites en mode Édition est modifiable
    When je choisis "Non" dans la cellule "Chauffé/refroidi" du tableau des sites en mode Édition
    Then la cellule "Surface chauffée (m²)" du tableau des sites en mode Édition n'est pas modifiable

  Scenario: Une surface chauffée supérieure à la surface est refusée
    When je choisis "Oui" dans la cellule "Chauffé/refroidi" du tableau des sites en mode Édition
    And je saisis "200" dans la cellule "Surface chauffée (m²)" du tableau des sites en mode Édition
    Then la cellule "Surface chauffée (m²)" du tableau des sites en mode Édition affiche l'erreur "ER_039"

  Scenario: Une surface inférieure à la surface chauffée est refusée
    When je choisis "Oui" dans la cellule "Chauffé/refroidi" du tableau des sites en mode Édition
    And je saisis "100" dans la cellule "Surface chauffée (m²)" du tableau des sites en mode Édition
    And je quitte la cellule "Surface chauffée (m²)" du tableau des sites en mode Édition
    And je saisis "50" dans la cellule "Surface du bâtiment (m²)" du tableau des sites en mode Édition
    Then la cellule "Surface du bâtiment (m²)" du tableau des sites en mode Édition affiche l'erreur "ER_043"

  Scenario: Un SIREN inconnu bloque la cellule
    When je saisis "123456789" dans la cellule "SIREN du propriétaire" du tableau des sites en mode Édition
    Then la cellule "SIREN du propriétaire" du tableau des sites en mode Édition affiche l'erreur "ER_033"
    When je quitte la cellule "SIREN du propriétaire" du tableau des sites en mode Édition
    Then la popin "Erreur de saisie" est affichée
    And la popin "Erreur de saisie" signale une erreur sur le champ "SIREN propriétaire"

  Scenario: Modifier le SIREN propriétaire met à jour la raison sociale
    When je saisis "237500079" dans la cellule "SIREN du propriétaire" du tableau des sites en mode Édition
    And je quitte la cellule "SIREN du propriétaire" du tableau des sites en mode Édition
    Then l'indicateur de sauvegarde affiche "Sauvegardé il y a 0 min"
    And la raison sociale à côté de la cellule "SIREN du propriétaire" du tableau des sites en mode Édition est renseignée

  Scenario: Choisir un niveau HPE met à jour le niveau du bâtiment et du site
    When je choisis "Bâtiment performant" dans la cellule "Niveau HPE du bâtiment" du tableau des sites en mode Édition
    Then l'indicateur de sauvegarde affiche "Sauvegardé il y a 0 min"
    And la cellule "Niveau HPE du bâtiment" du tableau des sites en mode Édition affiche "Bâtiment performant"
    And le niveau HPE du site dans le tableau des sites en mode Édition est "Bâtiment performant"

  Scenario: Quitter le tableau est bloqué tant qu'une cellule est en erreur
    When je saisis "" dans la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    And je sélectionne l'onglet "Vue carte" de la page Sites
    Then la popin "Erreur de saisie" est affichée
    When je clique sur "J'ai compris"
    Then le mode "Édition" du tableau des sites est sélectionné

  Scenario: Un nom déjà utilisé dans le site est refusé
    When je saisis "e2e-tableau-edition-bat-principal" dans la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    And je quitte la cellule "Nom du bâtiment" du tableau des sites en mode Édition
    Then l'indicateur de sauvegarde affiche "Sauvegardé il y a 0 min"
    When je saisis "E2E-TABLEAU-EDITION-BAT-PRINCIPAL" dans la cellule "Nom du bâtiment" du 2e bâtiment du tableau des sites en mode Édition
    Then la cellule "Nom du bâtiment" du 2e bâtiment du tableau des sites en mode Édition affiche l'erreur "ER_021"
    When je quitte la cellule "Nom du bâtiment" du 2e bâtiment du tableau des sites en mode Édition
    Then la popin "Erreur de saisie" est affichée
    And la popin "Erreur de saisie" signale une erreur sur le champ "Nom"

  Scenario: Vérifier un site complet passe son statut à Vérifié
    When je saisis "e2e-tableau-verif-complet" dans le champ de recherche des sites
    And je choisis "Vérifier ce site" pour le site "e2e-tableau-verif-complet" du tableau des sites en mode Édition
    Then le site "e2e-tableau-verif-complet" est vérifié dans le tableau des sites en mode Édition

  Scenario: Vérifier un site incomplet affiche la popin "Des informations sont manquantes"
    When je saisis "e2e-tableau-verif-incomplet" dans le champ de recherche des sites
    And je choisis "Vérifier ce site" pour le site "e2e-tableau-verif-incomplet" du tableau des sites en mode Édition
    Then la popin "Des informations sont manquantes" est affichée

  Scenario: Supprimer un site sélectionné depuis le ruban de suppression
    When je saisis "e2e-tableau-suppression" dans le champ de recherche des sites
    And je coche le site "e2e-tableau-suppression-site" du tableau des sites en mode Édition
    Then le ruban de suppression affiche "1 site à supprimer"
    When je confirme la suppression depuis le ruban
    Then la popin "Suppression de 1 site" est affichée
    When je clique sur "Supprimer 1 site" dans la popin "Suppression de 1 site"
    Then la notification "Le site a bien été supprimé" est affichée
    And le site "e2e-tableau-suppression-site" n'est plus affiché dans le tableau des sites en mode Édition
