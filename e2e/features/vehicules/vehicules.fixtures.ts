import { ConsommationAnnuelleValue } from "@domains/consommation-vehicules/consommation-vehicules.models";

export const vehiculesFixtures: ConsommationAnnuelleValue[] = [
  {
    annee: 2022,
    essence: {
      valeur: 15000,
      unit: 'litre',
      nombreVehicules: 45
    },
    diesel: {
      valeur: 15000,
      unit: 'litre',
      nombreVehicules: 45
    },
    gaz: {
      valeur: 15000,
      unit: 'litre',
      nombreVehicules: 45
    },
    electrique: {
      valeur: 15000,
      unit: 'kwh',
      nombreVehicules: 45
    },
    opId: '219400801'
  },
  {
    annee: 2023,
    essence: {
      valeur: 20000,
      unit: 'litre',
      nombreVehicules: 45
    },
    diesel: {
      valeur: 20000,
      unit: 'litre',
      nombreVehicules: 45
    },
    gaz: {
      valeur: 20000,
      unit: 'litre',
      nombreVehicules: 45
    },
    electrique: {
      valeur: 20000,
      unit: 'kwh',
      nombreVehicules: 45
    },
    opId: '219400801'
  },
];
