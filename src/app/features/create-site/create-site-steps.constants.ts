import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';

export const CREATE_SITE_STEPS: readonly TunnelStep[] = [
  {
    label: 'Parcelles',
    tooltip: {
      title: 'Définition des parcelles',
      description: 'Localisez le site et sélectionnez ses parcelles cadastrales',
    },
  },
  {
    label: 'Identité du site',
    tooltip: {
      title: 'Identité du site',
      description: 'Renseignez le nom, l’adresse principale et l’usage du site',
    },
  },
  {
    label: 'Bâtiments et RNB',
    tooltip: {
      title: 'Rationalisation des bâtiments et RNB',
      description: 'Répartir les RNB entre les bâtiments',
    },
  },
  {
    label: 'Informations des bâtiments',
    tooltip: {
      title: 'Informations des bâtiments',
      description: 'Renseignez les caractéristiques de chaque bâtiment',
    },
  },
  {
    label: 'Récapitulatif',
    tooltip: {
      title: 'Récapitulatif',
      description: 'Vérifiez les informations avant de valider définitivement',
    },
  },
];
