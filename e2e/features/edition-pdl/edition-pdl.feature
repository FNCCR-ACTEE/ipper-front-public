@features/pdl-edit @features/pdl-details @features/pdls
@domains/pdls
Feature: Édition d'un point de livraison

  Background:
    Given l'application Ipper est démarrée
    And je sélectionne l'OP "237500079"
    And je navigue vers "Points de livraison"
    And je charge l'identifiant PDL du setup edition-pdl
    When je clique sur le PDL créé dans le tableau pour ouvrir les détails
    Then le drawer de détails du PDL est affiché
